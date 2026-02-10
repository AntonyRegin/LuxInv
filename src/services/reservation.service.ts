import { ReservationRepository } from '../repositories/reservation.repository';
import { InventoryRepository } from '../repositories/inventory.repository';
import { UserRepository } from '../repositories/user.repository';
import { AuditLogRepository } from '../repositories/auditLog.repository';
import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';
import { SIMULATION, RATING } from '../utils/constants';

export class ReservationService {
    private reservationRepo: ReservationRepository;
    private inventoryRepo: InventoryRepository;
    private userRepo: UserRepository;
    private auditRepo: AuditLogRepository;

    constructor() {
        this.reservationRepo = new ReservationRepository();
        this.inventoryRepo = new InventoryRepository();
        this.userRepo = new UserRepository();
        this.auditRepo = new AuditLogRepository();
    }

    async holdStock(userId: string, inventoryId: string, quantity: number) {
        // Backend Safety Check
        const user = await this.userRepo.findById(userId);
        if (user?.isAdmin) {
            throw new Error('Admins cannot perform user reservations.');
        }

        const result = await prisma.$transaction(async (tx) => {
            const item = await this.inventoryRepo.findById(inventoryId, tx);
            if (!item) throw new Error('Item not found');

            if (item.totalQuantity - item.reservedQuantity < quantity) {
                throw new Error('Insufficient stock');
            }

            await this.inventoryRepo.update(inventoryId, { reservedQuantity: { increment: quantity } }, tx);

            const reservationData: Prisma.ReservationUncheckedCreateInput = {
                userId,
                inventoryId,
                quantity,
                status: 'PENDING'
            };
            return this.reservationRepo.create(reservationData, tx);
        });

        const auditData: Prisma.AuditLogUncheckedCreateInput = {
            actorId: userId,
            entityId: inventoryId,
            action: 'HOLD',
            metadata: JSON.stringify({ reservationId: result.id, quantity })
        };
        await this.auditRepo.create(auditData);

        return result;
    }

    async completeReservation(reservationId: string) {
        // 80% Success Chance
        const isSuccess = Math.random() < SIMULATION.SUCCESS_RATE;

        const result = await prisma.$transaction(async (tx) => {
            const reservation = await this.reservationRepo.findById(reservationId, true, tx);
            if (!reservation || reservation.status !== 'PENDING') {
                throw new Error('Invalid reservation');
            }

            if (isSuccess) {
                await this.inventoryRepo.update(reservation.inventoryId, {
                    totalQuantity: { decrement: reservation.quantity },
                    reservedQuantity: { decrement: reservation.quantity }
                }, tx);

                const updated = await this.reservationRepo.update(reservationId, { status: 'SUCCESS' }, tx);
                return { status: 'SUCCESS', reservation: updated };
            } else {
                await this.inventoryRepo.update(reservation.inventoryId, {
                    reservedQuantity: { decrement: reservation.quantity }
                }, tx);

                const updated = await this.reservationRepo.update(reservationId, { status: 'FAILED' }, tx);
                return { status: 'FAILED', reservation: updated };
            }
        });

        const auditData: Prisma.AuditLogUncheckedCreateInput = {
            actorId: result.reservation.userId,
            entityId: result.reservation.inventoryId,
            action: result.status === 'SUCCESS' ? 'PURCHASE_COMPLETE' : 'PAYMENT_FAILED',
            metadata: JSON.stringify({ reservationId, quantity: result.reservation.quantity })
        };
        await this.auditRepo.create(auditData);

        return result;
    }

    async submitRating(reservationId: string, rating: number) {
        if (rating < RATING.MIN || rating > RATING.MAX) {
            throw new Error('Invalid rating');
        }

        await prisma.$transaction(async (tx) => {
            const reservation = await this.reservationRepo.findById(reservationId, true, tx);
            if (!reservation) throw new Error('Reservation not found');
            if (reservation.status !== 'SUCCESS') throw new Error('Can only rate completed orders');
            if (reservation.userRating) throw new Error('Already rated');

            await this.reservationRepo.update(reservationId, { userRating: rating }, tx);

            const inventory = (reservation as { inventory?: { averageRating?: number; ratingCount?: number } }).inventory;
            const oldAvg = inventory?.averageRating ?? 0;
            const oldCount = inventory?.ratingCount ?? 0;

            const newCount = oldCount + 1;
            const newAvg = ((oldAvg * oldCount) + rating) / newCount;

            await this.inventoryRepo.update(reservation.inventoryId, {
                averageRating: newAvg,
                ratingCount: newCount
            }, tx);
        });
    }

    async expireReservation(reservationId: string, inventoryId: string, quantity: number) {
        return prisma.$transaction(async (tx) => {
            // Restore inventory
            await this.inventoryRepo.update(inventoryId, {
                reservedQuantity: { decrement: quantity }
            }, tx);

            // Mark as FAILED (or EXPIRED)
            const updatedReservation = await this.reservationRepo.update(reservationId, { status: 'FAILED' }, tx);

            // Audit Log
            await this.auditRepo.create({
                action: 'CRON_RECOVERY',
                entityId: inventoryId,
                metadata: JSON.stringify({ reservationId, quantity })
            }, tx); // Pass tx to ensure it's part of the transaction

            return updatedReservation;
        });
    }

    async findStaleReservations(olderThan: Date) {
        return this.reservationRepo.findStalePending(olderThan);
    }

    async findByUser(userId: string) {
        return this.reservationRepo.findByUser(userId);
    }
}
