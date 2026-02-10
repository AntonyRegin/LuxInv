import { Response, NextFunction } from 'express';
import { AdminService } from '../services/admin.service';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const adminService = new AdminService();

export const getAdminHistory = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const adminId = req.params.adminId;
        if (req.user!.userId !== adminId) {
            throw new AppError('Forbidden', HTTP_STATUS.FORBIDDEN, 'FORBIDDEN');
        }

        const logs = await adminService.getHistory(adminId);
        res.json(logs);
    } catch (err: unknown) {
        if (err instanceof Error && err.message.includes('Unauthorized')) {
            next(new AppError(err.message, HTTP_STATUS.FORBIDDEN, 'FORBIDDEN'));
        } else {
            next(err);
        }
    }
};
