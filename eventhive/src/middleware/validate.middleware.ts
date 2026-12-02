import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodType } from 'zod';
import { AppError, FieldError } from '../utils/app-error';

export const toFieldErrors = (err: ZodError): FieldError[] =>
  err.issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));

/** Validates req.body and replaces it with the parsed (typed, stripped) value. */
export const validateBody =
  (schema: ZodType) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      throw new AppError(400, 'Validation Error', toFieldErrors(result.error));
    }
    req.body = result.data;
    next();
  };

/** Validates req.params (read-only check; Express 5 params are not reassigned). */
export const validateParams =
  (schema: ZodType) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      throw new AppError(400, 'Validation Error', toFieldErrors(result.error));
    }
    next();
  };

/** Validates req.query (read-only check; Express 5 query is a getter). */
export const validateQuery =
  (schema: ZodType) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      throw new AppError(400, 'Validation Error', toFieldErrors(result.error));
    }
    next();
  };
