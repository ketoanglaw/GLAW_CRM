import { Router } from 'express';
import type { UserRole } from '@prisma/client';
import { authenticate, attachUserFromDb, requireRoles } from './auth.js';

export function protectedRouter(...roles: UserRole[]) {
  const router = Router();
  router.use(authenticate, attachUserFromDb());
  if (roles.length > 0) router.use(requireRoles(...roles));
  return router;
}

export const authMiddleware = [authenticate, attachUserFromDb()] as const;
