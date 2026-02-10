import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

export interface AuthPayload {
    userId: string;
    email: string;
    isAdmin: boolean;
}

export interface AuthenticatedRequest extends Request {
    user?: AuthPayload;
}

export async function authMiddleware(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

        if (!token) {
            throw new AppError('Authentication required', HTTP_STATUS.UNAUTHORIZED, 'UNAUTHORIZED');
        }

        const decoded = jwt.verify(token, JWT_SECRET) as AuthPayload;
        const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

        if (!user) {
            throw new AppError('User not found', HTTP_STATUS.UNAUTHORIZED, 'UNAUTHORIZED');
        }

        req.user = {
            userId: user.id,
            email: user.email,
            isAdmin: user.isAdmin
        };
        next();
    } catch (err) {
        if (err instanceof jwt.JsonWebTokenError) {
            next(new AppError('Invalid token', HTTP_STATUS.UNAUTHORIZED, 'INVALID_TOKEN'));
        } else {
            next(err);
        }
    }
}

export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;

    if (!token) {
        return next();
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (!err && decoded) {
            req.user = decoded as AuthPayload;
        }
        next();
    });
}
