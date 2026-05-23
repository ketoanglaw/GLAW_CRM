import { z } from 'zod';
import { protectedRouter } from '../middleware/protected.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { writeAuditLog } from '../audit/audit.service.js';

const router = protectedRouter();

const sourceSchema = z.object({ name: z.string().min(1).max(200) });
const categorySchema = z.object({ name: z.string().min(1).max(200), description: z.string().optional() });
const serviceSchema = z.object({
  categoryId: z.string().uuid(),
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  referencePrice: z.number().optional(),
  notes: z.string().optional(),
});

// Sources
router.get('/sources', async (_req, res, next) => {
  try {
    const items = await prisma.source.findMany({ orderBy: { name: 'asc' } });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/sources', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const data = sourceSchema.parse(req.body);
    const item = await prisma.source.create({ data });
    await writeAuditLog({ tableName: 'sources', recordId: item.id, action: 'CREATE', changedById: req.user!.id, newValues: item });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/sources/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const data = sourceSchema.parse(req.body);
    const item = await prisma.source.update({ where: { id: req.params.id }, data });
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/sources/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    await prisma.source.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Service categories
router.get('/service-categories', async (_req, res, next) => {
  try {
    const items = await prisma.serviceCategory.findMany({
      orderBy: { name: 'asc' },
      include: { services: true },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/service-categories', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const data = categorySchema.parse(req.body);
    const item = await prisma.serviceCategory.create({ data });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/service-categories/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const data = categorySchema.parse(req.body);
    const item = await prisma.serviceCategory.update({ where: { id: req.params.id }, data });
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/service-categories/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    await prisma.serviceCategory.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Services
router.get('/services', async (req, res, next) => {
  try {
    const categoryId = req.query.categoryId as string | undefined;
    const items = await prisma.service.findMany({
      where: categoryId ? { categoryId } : undefined,
      include: { category: true },
      orderBy: { name: 'asc' },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/services', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const data = serviceSchema.parse(req.body);
    const item = await prisma.service.create({ data });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/services/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const data = serviceSchema.partial().parse(req.body);
    const item = await prisma.service.update({ where: { id: req.params.id }, data });
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/services/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    await prisma.service.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
