import { z } from 'zod';
import { protectedRouter } from '../middleware/protected.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { parsePagination, paginated } from '../utils/helpers.js';

const router = protectedRouter('admin' as const);

// Audit logs
router.get('/audit-logs', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req);
    const tableName = req.query.table as string | undefined;
    const where = tableName ? { tableName } : {};
    const [items, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take: limit,
        orderBy: { changedAt: 'desc' },
        include: { changedBy: { select: { fullName: true, username: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);
    res.json(paginated(items, total, page, limit));
  } catch (e) { next(e); }
});

// Email queue status
router.get('/email-queue', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req);
    const status = req.query.status as string | undefined;
    const where = status ? { status: status as 'pending' | 'sent' | 'failed' } : {};
    const [items, total] = await Promise.all([
      prisma.emailQueue.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.emailQueue.count({ where }),
    ]);
    res.json(paginated(items, total, page, limit));
  } catch (e) { next(e); }
});

// SMTP settings (stored in app_settings)
router.get('/settings/email', async (_req, res, next) => {
  try {
    const setting = await prisma.appSetting.findUnique({ where: { key: 'smtp' } });
    res.json({ settings: setting?.value ?? {} });
  } catch (e) { next(e); }
});

router.put('/settings/email', async (req, res, next) => {
  try {
    const schema = z.object({
      host: z.string(),
      port: z.number(),
      user: z.string(),
      pass: z.string().optional(),
      from: z.string().email(),
    });
    const value = schema.parse(req.body);
    const setting = await prisma.appSetting.upsert({
      where: { key: 'smtp' },
      create: { key: 'smtp', value },
      update: { value },
    });
    res.json({ settings: setting.value });
  } catch (e) { next(e); }
});

// Users list for admin (reuse from users module - add stats)
router.get('/stats', async (_req, res, next) => {
  try {
    const [users, deals, tasks, invoices] = await Promise.all([
      prisma.user.count(),
      prisma.deal.count({ where: { deletedAt: null } }),
      prisma.task.count(),
      prisma.invoice.count({ where: { deletedAt: null } }),
    ]);
    res.json({ users, deals, tasks, invoices });
  } catch (e) { next(e); }
});

export default router;
