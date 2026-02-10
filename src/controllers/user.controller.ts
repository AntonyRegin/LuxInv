import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserService } from '../services/user.service';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

const userService = new UserService();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

export const login = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { email } = req.body;
        if (!email) throw new AppError('Email is required', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');

        const user = await userService.login(email);
        if (!user) {
            throw new AppError('User not found. Please use a seeded email like user1@example.com', HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
        }

        const token = jwt.sign(
            { userId: user.id, email: user.email, isAdmin: user.isAdmin },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({ user, token });
    } catch (err) {
        next(err);
    }
};

export const getUserLogs = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.params.userId;
        if (req.user!.userId !== userId) {
            throw new AppError('Forbidden', HTTP_STATUS.FORBIDDEN, 'FORBIDDEN');
        }
        const logs = await userService.getUserLogs(userId);
        res.json(logs);
    } catch (err) {
        next(err);
    }
};

export const getWishlist = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.params.userId;
        if (req.user!.userId !== userId) {
            throw new AppError('Forbidden', HTTP_STATUS.FORBIDDEN, 'FORBIDDEN');
        }
        const wishlist = await userService.getWishlist(userId);
        res.json(wishlist);
    } catch (err) {
        next(err);
    }
};

export const getUserReservations = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.params.userId;
        if (req.user!.userId !== userId) {
            throw new AppError('Forbidden', HTTP_STATUS.FORBIDDEN, 'FORBIDDEN');
        }
        const reservations = await userService.getUserReservations(userId);
        res.json(reservations);
    } catch (err) {
        next(err);
    }
};

export const toggleWishlist = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { inventoryId } = req.body;
        const userId = req.user!.userId;
        if (!inventoryId) throw new AppError('Inventory ID required', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');

        const result = await userService.toggleWishlist(userId, inventoryId);
        res.json(result);
    } catch (err) {
        next(err);
    }
};

export const getUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.params.userId;
        if (req.user!.userId !== userId) {
            throw new AppError('Forbidden', HTTP_STATUS.FORBIDDEN, 'FORBIDDEN');
        }
        const user = await userService.getUser(userId);
        if (!user) throw new AppError('User not found', HTTP_STATUS.NOT_FOUND, 'NOT_FOUND');
        res.json(user);
    } catch (err) {
        next(err);
    }
};
