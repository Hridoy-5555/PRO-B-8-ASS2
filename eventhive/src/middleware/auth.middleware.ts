import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../utils/app-error';

type Role = 'attendee' | 'organizer';

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const header = req.headers.authorization;
  if (!header || !header.trim()) {
    throw new AppError(401, 'Authentication token is missing');
  }

  // Accept both "Bearer <token>" and "<token>"
  const parts = header.trim().split(/\s+/);
  let token: string;
  if (parts.length === 1) {
    token = parts[0];
  } else if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') {
    token = parts[1];
  } else {
    throw new AppError(401, 'Invalid authorization header');
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === 'string' ||
      typeof decoded.id !== 'number' ||
      (decoded.role !== 'attendee' && decoded.role !== 'organizer')
    ) {
      throw new AppError(401, 'Invalid token');
    }
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(401, 'Invalid or expired token');
  }
};

export const authorize =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, 'You do not have permission to perform this action');
    }
    next();
  };
