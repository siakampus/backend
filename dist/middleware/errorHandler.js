export class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
export const errorHandler = (err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.isOperational ? err.message : 'Internal server error';
    console.error('Error:', {
        name: err.name,
        message: err.message,
        stack: err.stack,
        statusCode,
    });
    res.status(statusCode).json({
        error: err.isOperational ? err.name : 'Internal server error',
        message,
        ...(process.env.NODE_ENV === 'development' &&
            !err.isOperational && { stack: err.stack }),
    });
};
export const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};
