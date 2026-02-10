import { Response, NextFunction } from 'express';
import { ReservationService } from '../services/reservation.service';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const reservationService = new ReservationService();

export const holdStock = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { inventoryId, quantity } = req.body;
        const userId = req.user!.userId;

        if (!inventoryId || !quantity) {
            throw new AppError('Missing required fields (inventoryId, quantity)', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');
        }

        const result = await reservationService.holdStock(userId, inventoryId, quantity);
        res.json(result);
    } catch (err: unknown) {
        if (err instanceof Error) {
            if (err.message === 'Insufficient stock') {
                return next(new AppError('Insufficient stock', HTTP_STATUS.CONFLICT, 'INSUFFICIENT_STOCK'));
            }
            if (err.message.includes('Admins cannot')) {
                return next(new AppError(err.message, HTTP_STATUS.FORBIDDEN, 'FORBIDDEN'));
            }
        }
        next(err);
    }
};

export const completeReservation = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const reservationId = req.params.reservationId || req.body.reservationId;
        if (!reservationId) throw new AppError('Reservation ID required', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');

        const result = await reservationService.completeReservation(reservationId);
        res.json(result);
    } catch (err: unknown) {
        if (err instanceof Error && err.message.includes('Invalid reservation')) {
            next(new AppError(err.message, HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST'));
        } else {
            next(err);
        }
    }
};

export const submitRating = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { rating } = req.body;
        const reservationId = req.params.reservationId || req.body.reservationId;

        if (!reservationId || !rating) {
            throw new AppError('Invalid rating data (reservationId, rating required)', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');
        }

        await reservationService.submitRating(reservationId, Number(rating));
        res.json({ status: 'SUCCESS', message: 'Rating submitted' });
    } catch (err: unknown) {
        if (err instanceof Error) {
            next(new AppError(err.message, HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST'));
        } else {
            next(err);
        }
    }
};
