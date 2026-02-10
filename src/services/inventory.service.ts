import { InventoryRepository } from '../repositories/inventory.repository';
import { AuditLogRepository } from '../repositories/auditLog.repository';
import { prisma } from '../lib/prisma';
import { Prisma } from '@prisma/client';

export class InventoryService {
    private inventoryRepo: InventoryRepository;
    private auditRepo: AuditLogRepository;

    constructor() {
        this.inventoryRepo = new InventoryRepository();
        this.auditRepo = new AuditLogRepository();
    }

    async getAll() {
        // Calculate available quantity dynamically as before
        const items = await this.inventoryRepo.findAll();
        return items.map((item: any) => ({
            ...item,
            availableQuantity: item.totalQuantity - item.reservedQuantity
        }));
    }

    async manageStock(userId: string, sku: string, name: string | undefined, qty: number, action: 'add' | 'remove' | 'set') {
        const mode = action || 'add';

        return prisma.$transaction(async (tx) => {
            let item;

            if (mode === 'add') {
                item = await this.inventoryRepo.upsert(
                    { sku },
                    { sku, name: name || sku, totalQuantity: qty, reservedQuantity: 0 },
                    { totalQuantity: { increment: qty } },
                    tx
                );
            } else if (mode === 'remove') {
                const current = await this.inventoryRepo.findBySku(sku, tx);
                if (!current) throw new Error('Item not found');

                if (current.totalQuantity - qty < current.reservedQuantity) {
                    throw new Error('Cannot reduce total below reserved quantity');
                }

                item = await this.inventoryRepo.updateBySku(sku, { totalQuantity: { decrement: qty } }, tx);
            } else if (mode === 'set') {
                item = await this.inventoryRepo.upsert(
                    { sku },
                    { sku, name: name || sku, totalQuantity: qty, reservedQuantity: 0 },
                    { totalQuantity: qty },
                    tx
                );
            }

            const auditData: Prisma.AuditLogUncheckedCreateInput = {
                actorId: userId,
                action: mode === 'remove' ? 'STOCK_REMOVE' : 'STOCK_ADD',
                entityId: item?.id,
                metadata: JSON.stringify({ mode, quantity: qty, newTotal: item?.totalQuantity })
            };
            await this.auditRepo.create(auditData, tx);

            return item;
        });
    }
}
