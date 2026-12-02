import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/app-error';
import { toFieldErrors } from './validate.middleware';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(404, `Route ${req.method} ${req.originalUrl} not found`));
};

// 4-parameter signature is what makes Express treat this as an error handler.
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation Error',
      errors: toFieldErrors(err),
    });
    return;
  }

  const e = err as { type?: string; code?: string; status?: number };

  // Malformed JSON body
  if (e && (e.type === 'entity.parse.failed' || e.type === 'entity.too.large')) {
    res.status(400).json({ success: false, message: 'Invalid JSON request body' });
    return;
  }

  // PostgreSQL: unique violation
  if (e && e.code === '23505') {
    res.status(409).json({ success: false, message: 'Resource already exists' });
    return;
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, message: 'Internal Server Error' });
};
