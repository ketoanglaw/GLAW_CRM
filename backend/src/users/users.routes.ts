import { Router } from 'express';
import { z } from 'zod';
import { UserRole } from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { authenticate, attachUserFromDb, requireRoles } from '../middleware/auth.js';
import { hashPassword } from '../auth/auth.service.js';
import { AppError } from '../utils/errors.js';
import { writeAuditLog } from '../audit/audit.service.js';

const router = Router();

router.use(authenticate, attachUserFromDb(), requireRoles('admin'));

const createUserSchema = z.object({
  username: z.string().min(3).max(100),
  password: z.string().min(8),
  fullName: z.string().min(1).max(200),
  email: z.string().email(),
  role: z.nativeEnum(UserRole),
  position: z.string().optional(),
  department: z.string().optional(),
});

const updateUserSchema = createUserSchema.partial().omit({ password: true }).extend({
  password: z.string().min(8).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

router.get('/', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        position: true,
        department: true,
        status: true,
        createdAt: true,
      },
    });
    res.json({ users });
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createUserSchema.parse(req.body);
    const existing = await prisma.user.findFirst({
      where: { OR: [{ username: data.username }, { email: data.email }] },
    });
    if (existing) throw new AppError(409, 'Username hoặc email đã tồn tại');

    const passwordHash = await hashPassword(data.password);
    const user = await prisma.user.create({
      data: {
        username: data.username,
        passwordHash,
        fullName: data.fullName,
        email: data.email,
        role: data.role,
        position: data.position,
        department: data.department,
      },
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    await writeAuditLog({
      tableName: 'users',
      recordId: user.id,
      action: 'CREATE',
      changedById: req.user!.id,
      newValues: user,
    });

    res.status(201).json({ user });
  } catch (e) {
    next(e);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const data = updateUserSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError(404, 'Không tìm thấy user');

    const updateData: Record<string, unknown> = { ...data };
    if (data.password) {
      updateData.passwordHash = await hashPassword(data.password);
      delete updateData.password;
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: {
        id: true,
        username: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
      },
    });

    await writeAuditLog({
      tableName: 'users',
      recordId: user.id,
      action: 'UPDATE',
      changedById: req.user!.id,
      oldValues: { role: existing.role, status: existing.status },
      newValues: user,
    });

    res.json({ user });
  } catch (e) {
    next(e);
  }
});

export default router;
