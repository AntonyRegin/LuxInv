import { prisma } from '../lib/prisma';
import { Prisma, InventoryItem } from '@prisma/client';

export class InventoryRepository {
    async findAll(tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.findMany();
    }

    async findById(id: string, tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.findUnique({ where: { id } });
    }

    async findBySku(sku: string, tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.findUnique({ where: { sku } });
    }

    async create(data: Prisma.InventoryItemCreateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.create({ data });
    }

    async update(id: string, data: Prisma.InventoryItemUpdateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.update({ where: { id }, data });
    }

    async updateBySku(sku: string, data: Prisma.InventoryItemUpdateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.update({ where: { sku }, data });
    }

    async upsert(where: Prisma.InventoryItemWhereUniqueInput, create: Prisma.InventoryItemCreateInput, update: Prisma.InventoryItemUpdateInput, tx: Prisma.TransactionClient = prisma) {
        return tx.inventoryItem.upsert({ where, create, update });
    }
}
