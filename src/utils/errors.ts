export class AppError extends Error {
  public readonly statusCode: number;
  public readonly status: string;
  public readonly isOperational: boolean;
  public readonly data?: any;

  constructor(message: string, statusCode: number, data?: any) {
    super(message);

    this.statusCode = statusCode;
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOperational = true;
    this.data = data;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, data?: any) {
    super(message, 404, data);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string, data?: any) {
    super(message, 401, data);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string, data?: any) {
    super(message, 403, data);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, data?: any) {
    super(message, 422, data);
  }
}
