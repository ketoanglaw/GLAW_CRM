import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message, code: err.code });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Dữ liệu không hợp lệ',
      details: err.flatten().fieldErrors,
    });
  }
  console.error(err);
  return res.status(500).json({ error: 'Lỗi máy chủ nội bộ' });
}
