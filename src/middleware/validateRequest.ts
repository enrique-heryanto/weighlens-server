import { Request, Response, NextFunction } from 'express';
import { AnyZodObject } from 'zod';
import { ValidationError } from '../utils/errors';

/**
 * Middleware to validate request data against a Zod schema
 * @param schema - The Zod schema to validate against
 * @returns Middleware function
 */
const validateRequest = (schema: AnyZodObject) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validation = schema.safeParse({
        body: req.body || {},
        query: req.query || {},
        params: req.params || {},
      });

      if (!validation.success) {
        // Group errors by their path structure
        const errorData: any = {};

        validation.error.errors.forEach((err) => {
          const [section, field] = err.path;

          if (!errorData[section]) {
            errorData[section] = {};
          }

          errorData[section][field] = {
            message: err.message,
            code: err.code,
          };
        });

        throw new ValidationError('Validation failed', errorData);
      }

      // Replace request data with validated/transformed data
      const { body, query, params } = validation.data;

      if (body !== undefined) req.body = body;
      if (query !== undefined) req.query = query;
      if (params !== undefined) req.params = params;

      next();
    } catch (error) {
      next(error);
    }
  };
};

export default validateRequest;
