import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export class WishlistRepository {
    async findByUser(userId: string, tx: Prisma.TransactionClient = prisma) {
        return tx.wishlist.findMany({
            where: { userId },
            include: { inventory: true }
        });
    }

    async findUnique(userId: string, inventoryId: string, tx: Prisma.TransactionClient = prisma) {
        return tx.wishlist.findUnique({
            where: {
                userId_inventoryId: { userId, inventoryId }
            }
        });
    }

    async create(userId: string, inventoryId: string, tx: Prisma.TransactionClient = prisma) {
        return tx.wishlist.create({
            data: { userId, inventoryId }
        });
    }

    async delete(id: string, tx: Prisma.TransactionClient = prisma) {
        return tx.wishlist.delete({ where: { id } });
    }
}
