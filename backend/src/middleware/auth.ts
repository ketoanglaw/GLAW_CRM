import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '@prisma/client';
import { AppError } from '../utils/errors.js';

export interface AuthUser {
  id: string;
  username: string;
  role: UserRole;
  fullName: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret';

export function signAccessToken(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '15m' },
  );
}

export function verifyAccessToken(token: string): { sub: string; username: string; role: UserRole } {
  return jwt.verify(token, JWT_SECRET) as { sub: string; username: string; role: UserRole };
}

export function authenticate(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.access_token;
  if (!token) {
    return next(new AppError(401, 'Chưa đăng nhập'));
  }
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      username: payload.username,
      role: payload.role,
      fullName: '',
      email: '',
    };
    next();
  } catch {
    next(new AppError(401, 'Phiên đăng nhập hết hạn'));
  }
}

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'Chưa đăng nhập'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'Không có quyền truy cập'));
    }
    next();
  };
}

export function attachUserFromDb() {
  return async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user?.id) return next();
    const { prisma } = await import('../utils/prisma.js');
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, username: true, role: true, fullName: true, email: true, status: true },
    });
    if (!user || user.status !== 'active') {
      return next(new AppError(401, 'Tài khoản không hợp lệ'));
    }
    req.user = user;
    next();
  };
}
