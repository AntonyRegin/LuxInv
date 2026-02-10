import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export class UserRepository {
    async findById(id: string, tx: Prisma.TransactionClient = prisma) {
        return tx.user.findUnique({ where: { id } });
    }

    async findByEmail(email: string, tx: Prisma.TransactionClient = prisma) {
        return tx.user.findUnique({ where: { email } });
    }

    async findAll(tx: Prisma.TransactionClient = prisma) {
        return tx.user.findMany(); // For debug route
    }
}
