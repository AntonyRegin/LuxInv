import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/AppError';
import { HTTP_STATUS } from '../utils/constants';

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json(err.toJSON());
    }

    console.error('[Error]', err);

    const isProd = process.env.NODE_ENV === 'production';
    const message = isProd ? 'Internal server error' : err.message;

    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        error: message,
        code: 'INTERNAL_ERROR'
    });
}
