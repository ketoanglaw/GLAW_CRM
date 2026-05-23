import { z } from 'zod';
import { protectedRouter } from '../middleware/protected.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { staffTaskFilter, canAccessStaffResource } from '../utils/helpers.js';
import { notifyUser, notifyByRole } from '../notifications/notify.service.js';

const router = protectedRouter();

// Tasks
router.get('/tasks', async (req, res, next) => {
  try {
    const stage = req.query.stage != null ? Number(req.query.stage) : undefined;
    const dealId = req.query.dealId as string | undefined;
    const isStaff = req.user!.role === 'staff';
    const where = {
      ...(isStaff ? staffTaskFilter(req.user!.id) : {}),
      ...(stage != null ? { stage } : {}),
      ...(dealId ? { dealId } : {}),
      parentTaskId: null,
    };
    const items = await prisma.task.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        assignee: { select: { fullName: true } },
        deal: { select: { name: true } },
        subtasks: true,
      },
    });
    const enriched = items.map((t) => {
      const total = t.subtasks.length;
      const done = t.subtasks.filter((s) => s.stage === 3).length;
      return { ...t, subtaskProgress: total ? { done, total } : null };
    });
    res.json({ items: enriched });
  } catch (e) { next(e); }
});

router.get('/tasks/:id', async (req, res, next) => {
  try {
    const item = await prisma.task.findUnique({
      where: { id: req.params.id },
      include: {
        assignee: true,
        supporter: true,
        subtasks: true,
        reviews: true,
        activities: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!item) throw new AppError(404, 'Không tìm thấy');
    if (!canAccessStaffResource(req.user!.role, req.user!.id, item)) throw new AppError(403, 'Không có quyền');
    res.json({ item });
  } catch (e) { next(e); }
});

router.post('/tasks', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string(),
      taskType: z.enum(['normal', 'review', 'follow_up']).optional(),
      dealId: z.string().uuid().optional(),
      companyId: z.string().uuid().optional(),
      serviceId: z.string().uuid().optional(),
      content: z.string().optional(),
      assigneeId: z.string().uuid().optional(),
      supporterId: z.string().uuid().optional(),
      parentTaskId: z.string().uuid().optional(),
      deadline: z.string().optional(),
      stage: z.number().int().min(0).max(4).optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.task.create({
      data: {
        ...data,
        deadline: data.deadline ? new Date(data.deadline) : undefined,
        createdById: req.user!.id,
      },
    });
    const notifyIds = [data.assigneeId, data.supporterId].filter(Boolean) as string[];
    for (const uid of notifyIds) {
      await notifyUser(uid, 'Task mới', item.name, 'Bạn được giao task mới.', `/tasks/${item.id}`);
    }
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/tasks/:id', async (req, res, next) => {
  try {
    const existing = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError(404, 'Không tìm thấy');
    if (!canAccessStaffResource(req.user!.role, req.user!.id, existing)) throw new AppError(403, 'Không có quyền');
    const schema = z.object({
      name: z.string().optional(),
      stage: z.number().int().min(0).max(4).optional(),
      assigneeId: z.string().uuid().optional().nullable(),
      supporterId: z.string().uuid().optional().nullable(),
      deadline: z.string().optional().nullable(),
      content: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.task.update({
      where: { id: req.params.id },
      data: {
        ...data,
        deadline: data.deadline ? new Date(data.deadline) : data.deadline === null ? null : undefined,
      },
    });
    res.json({ item });
  } catch (e) { next(e); }
});

// Task reviews
router.post('/tasks/:id/reviews', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user!.role)) throw new AppError(403, 'Chỉ manager/admin đánh giá');
    const schema = z.object({ score: z.number().int().min(1).max(10), notes: z.string().optional() });
    const data = schema.parse(req.body);
    const item = await prisma.taskReview.create({
      data: { taskId: req.params.id, ...data, createdById: req.user!.id },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Activities
router.get('/activities', async (req, res, next) => {
  try {
    const dealId = req.query.dealId as string | undefined;
    const taskId = req.query.taskId as string | undefined;
    const items = await prisma.activity.findMany({
      where: { ...(dealId ? { dealId } : {}), ...(taskId ? { taskId } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { deal: { select: { name: true } } },
    });
    const enriched = items.map((a) => {
      let durationMins: number | null = null;
      if (a.startedAt && a.endedAt) {
        durationMins = (a.endedAt.getTime() - a.startedAt.getTime()) / 60000;
      }
      return { ...a, durationMins };
    });
    res.json({ items: enriched });
  } catch (e) { next(e); }
});

router.post('/activities', async (req, res, next) => {
  try {
    const schema = z.object({
      activityType: z.enum(['call', 'meeting', 'email', 'note']),
      dealId: z.string().uuid().optional(),
      taskId: z.string().uuid().optional(),
      invoiceId: z.string().uuid().optional(),
      content: z.string().optional(),
      location: z.string().optional(),
      startedAt: z.string().optional(),
      endedAt: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.activity.create({
      data: {
        ...data,
        startedAt: data.startedAt ? new Date(data.startedAt) : undefined,
        endedAt: data.endedAt ? new Date(data.endedAt) : undefined,
        createdById: req.user!.id,
      },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Reminders
router.get('/reminders', async (req, res, next) => {
  try {
    const status = req.query.status as string | undefined;
    const items = await prisma.reminder.findMany({
      where: status ? { status: status as 'pending' | 'sent' | 'cancelled' } : undefined,
      orderBy: { remindAt: 'asc' },
      take: 100,
    });
    const now = Date.now();
    const enriched = items.map((r) => ({
      ...r,
      dueSoon: r.status === 'pending' && r.remindAt.getTime() - now <= 60 * 60 * 1000,
    }));
    res.json({ items: enriched });
  } catch (e) { next(e); }
});

router.post('/reminders', async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string(),
      content: z.string().optional(),
      dealId: z.string().uuid().optional(),
      taskId: z.string().uuid().optional(),
      invoiceId: z.string().uuid().optional(),
      remindAt: z.string(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.reminder.create({
      data: { ...data, remindAt: new Date(data.remindAt), createdById: req.user!.id },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/reminders/:id/cancel', async (req, res, next) => {
  try {
    const item = await prisma.reminder.update({
      where: { id: req.params.id },
      data: { status: 'cancelled' },
    });
    res.json({ item });
  } catch (e) { next(e); }
});

export default router;
