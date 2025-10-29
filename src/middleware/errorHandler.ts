import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

/**
 * Global error handler middleware
 * @param err - The error object
 * @param req - The request object
 * @param res - The response object
 * @param next - The next middleware function
 */
const errorHandler = (err: any, req: Request, res: Response, next: NextFunction): void => {
  // If the error is an instance of AppError, use its status code and message
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: err.status,
      message: err.message,
      data: err.data,
    });
    return;
  }

  // Handle JSON parsing errors (preserve 400 status)
  if (err instanceof SyntaxError && (err as any).status === 400 && 'body' in err) {
    res.status(400).json({
      status: 'error',
      message: 'Invalid JSON format in request body',
      data: null,
    });
    return;
  }

  // For other errors, log them to the console
  console.error('Unhandled error:', err);
  
  // Use the original status code if available, otherwise default to 500
  const statusCode = err.statusCode || err.status || 500;
  
  res.status(statusCode).json({
    status: 'error',
    data: null,
    message: env.NODE_ENV === 'production' ? 'Internal Server Error' : err.message,
    stack: env.NODE_ENV === 'production' ? undefined : err.stack,
  });
};

export default errorHandler;
