import { Response, NextFunction } from 'express';
import { InventoryService } from '../services/inventory.service';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const inventoryService = new InventoryService();

export const getInventory = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const inventory = await inventoryService.getAll();
        res.json(inventory);
    } catch (err) {
        next(err);
    }
};

export const addStock = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { sku, name, quantity, action } = req.body;
        const userId = req.user!.userId;

        if (!sku || quantity === undefined) {
            throw new AppError('Missing required fields (sku, quantity)', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');
        }

        const qty = Number(quantity);
        const result = await inventoryService.manageStock(userId, sku, name || sku, qty, action || 'add');
        res.json(result);
    } catch (err: unknown) {
        if (err instanceof AppError) next(err);
        else if (err instanceof Error) {
            if (err.message.includes('Cannot reduce')) {
                next(new AppError(err.message, HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST'));
            } else {
                next(err);
            }
        } else {
            next(err);
        }
    }
};
