import { HTTP_STATUS } from './constants';

export class AppError extends Error {
    constructor(
        public message: string,
        public statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR,
        public code: string = 'INTERNAL_ERROR'
    ) {
        super(message);
        Object.setPrototypeOf(this, AppError.prototype);
    }

    toJSON() {
        return {
            error: this.message,
            code: this.code
        };
    }
}
