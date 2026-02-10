import { Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';
import { AuthenticatedRequest } from './auth.middleware';

export function adminMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    if (!req.user) {
        return next(new AppError('Authentication required', HTTP_STATUS.UNAUTHORIZED, 'UNAUTHORIZED'));
    }
    if (!req.user.isAdmin) {
        return next(new AppError('Admin access required', HTTP_STATUS.FORBIDDEN, 'FORBIDDEN'));
    }
    next();
}
