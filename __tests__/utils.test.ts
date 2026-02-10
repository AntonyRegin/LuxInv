import { AppError } from '../src/utils/AppError';
import { HTTP_STATUS } from '../src/utils/constants';

describe('AppError', () => {
    it('creates error with default status code', () => {
        const err = new AppError('Test error');
        expect(err.message).toBe('Test error');
        expect(err.statusCode).toBe(HTTP_STATUS.INTERNAL_SERVER_ERROR);
        expect(err.code).toBe('INTERNAL_ERROR');
    });

    it('creates error with custom status and code', () => {
        const err = new AppError('Bad request', HTTP_STATUS.BAD_REQUEST, 'BAD_REQUEST');
        expect(err.statusCode).toBe(400);
        expect(err.code).toBe('BAD_REQUEST');
    });

    it('toJSON returns correct shape', () => {
        const err = new AppError('Test', 400, 'TEST');
        expect(err.toJSON()).toEqual({ error: 'Test', code: 'TEST' });
    });
});
