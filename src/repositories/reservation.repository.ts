import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export class ReservationRepository {
    async create(data: Prisma.ReservationUncheckedCreateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.reservation.create({ data });
    }

    async findById(id: string, includeInventory: boolean = false, tx: Prisma.TransactionClient = prisma) {
        return tx.reservation.findUnique({
            where: { id },
            include: { inventory: includeInventory }
        });
    }

    async update(id: string, data: Prisma.ReservationUpdateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.reservation.update({ where: { id }, data });
    }

    async findByUser(userId: string, tx: Prisma.TransactionClient = prisma) {
        return tx.reservation.findMany({
            where: { userId },
            include: { inventory: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    async findStalePending(olderThan: Date, tx: Prisma.TransactionClient = prisma) {
        return tx.reservation.findMany({
            where: {
                status: 'PENDING',
                createdAt: { lt: olderThan }
            }
        });
    }
}
