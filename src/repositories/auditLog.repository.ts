import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export class AuditLogRepository {
    async create(data: Prisma.AuditLogUncheckedCreateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.auditLog.create({ data });
    }

    //Get users audit logs
    async findByActor(actorId: string, tx: Prisma.TransactionClient = prisma) {
        return tx.auditLog.findMany({
            where: { actorId },
            orderBy: { timestamp: 'desc' },
            include: {
                inventory: true // Some queries include this
            }
        });
    }
}
