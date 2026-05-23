import { z } from 'zod';
import { protectedRouter } from '../middleware/protected.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import {
  parsePagination,
  paginated,
  staffOwnerFilter,
  staffCompanyFilter,
  staffContactFilter,
  canAccessStaffResource,
} from '../utils/helpers.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { notifyUser } from '../notifications/notify.service.js';

const router = protectedRouter();

// Companies
router.get('/companies', async (req, res, next) => {
  try {
    const { page, limit, skip, search } = parsePagination(req);
    const isStaff = req.user!.role === 'staff';
    const where = {
      deletedAt: null,
      ...(isStaff ? staffCompanyFilter(req.user!.id) : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.company.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { primaryContact: true, owner1: { select: { fullName: true } } },
      }),
      prisma.company.count({ where }),
    ]);
    res.json(paginated(items, total, page, limit));
  } catch (e) { next(e); }
});

router.get('/companies/:id', async (req, res, next) => {
  try {
    const item = await prisma.company.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { primaryContact: true, owner1: true, owner2: true, source: true },
    });
    if (!item) throw new AppError(404, 'Không tìm thấy');
    if (!canAccessStaffResource(req.user!.role, req.user!.id, item)) throw new AppError(403, 'Không có quyền');
    res.json({ item });
  } catch (e) { next(e); }
});

router.post('/companies', async (req, res, next) => {
  try {
    const schema = z.object({
      companyCode: z.string(),
      name: z.string(),
      address: z.string().optional(),
      taxCode: z.string().optional(),
      industry: z.string().optional(),
      primaryContactId: z.string().uuid().optional(),
      sourceId: z.string().uuid().optional(),
      owner1Id: z.string().uuid().optional(),
      owner2Id: z.string().uuid().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.company.create({
      data: { ...data, createdById: req.user!.id },
    });
    await writeAuditLog({ tableName: 'companies', recordId: item.id, action: 'CREATE', changedById: req.user!.id });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/companies/:id', async (req, res, next) => {
  try {
    const existing = await prisma.company.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError(404, 'Không tìm thấy');
    if (!canAccessStaffResource(req.user!.role, req.user!.id, existing)) throw new AppError(403, 'Không có quyền');
    const item = await prisma.company.update({ where: { id: req.params.id }, data: req.body });
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/companies/:id', async (req, res, next) => {
  try {
    await prisma.company.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Contacts
router.get('/contacts', async (req, res, next) => {
  try {
    const { page, limit, skip, search } = parsePagination(req);
    const type = req.query.type as string | undefined;
    const isStaff = req.user!.role === 'staff';
    const where = {
      ...(isStaff ? staffContactFilter(req.user!.id) : {}),
      ...(type ? { type: type as 'customer' | 'partner' | 'other' } : {}),
      ...(search ? { fullName: { contains: search, mode: 'insensitive' as const } } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.contact.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.contact.count({ where }),
    ]);
    res.json(paginated(items, total, page, limit));
  } catch (e) { next(e); }
});

router.post('/contacts', async (req, res, next) => {
  try {
    const schema = z.object({
      contactCode: z.string(),
      fullName: z.string(),
      position: z.string().optional(),
      email: z.string().optional(),
      phone: z.string().optional(),
      type: z.enum(['customer', 'partner', 'other']).optional(),
      sourceId: z.string().uuid().optional(),
      owner1Id: z.string().uuid().optional(),
      owner2Id: z.string().uuid().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.contact.create({ data: { ...data, createdById: req.user!.id } });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/contacts/:id', async (req, res, next) => {
  try {
    const item = await prisma.contact.update({ where: { id: req.params.id }, data: req.body });
    res.json({ item });
  } catch (e) { next(e); }
});

// Deals
router.get('/deals', async (req, res, next) => {
  try {
    const { page, limit, skip, search } = parsePagination(req);
    const stage = req.query.stage != null ? Number(req.query.stage) : undefined;
    const isStaff = req.user!.role === 'staff';
    const where = {
      deletedAt: null,
      ...(isStaff ? staffOwnerFilter(req.user!.id) : {}),
      ...(stage != null ? { stage } : {}),
      ...(search ? { name: { contains: search, mode: 'insensitive' as const } } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.deal.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          company: { select: { name: true } },
          owner1: { select: { fullName: true } },
          service: { select: { name: true } },
        },
      }),
      prisma.deal.count({ where }),
    ]);
    res.json(paginated(items, total, page, limit));
  } catch (e) { next(e); }
});

router.get('/deals/:id', async (req, res, next) => {
  try {
    const item = await prisma.deal.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        company: true,
        owner1: true,
        owner2: true,
        service: true,
        quotations: { orderBy: { createdAt: 'desc' } },
        invoices: { where: { deletedAt: null } },
        tasks: { orderBy: { createdAt: 'desc' } },
        activities: { orderBy: { createdAt: 'desc' }, take: 30 },
      },
    });
    if (!item) throw new AppError(404, 'Không tìm thấy deal');
    if (!canAccessStaffResource(req.user!.role, req.user!.id, item)) throw new AppError(403, 'Không có quyền');
    res.json({ item });
  } catch (e) { next(e); }
});

router.post('/deals', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string(),
      companyId: z.string().uuid().optional(),
      contactId: z.string().uuid().optional(),
      referrerName: z.string().optional(),
      description: z.string().optional(),
      serviceId: z.string().uuid().optional(),
      stage: z.number().int().min(0).max(9).optional(),
      sourceId: z.string().uuid().optional(),
      owner1Id: z.string().uuid().optional(),
      owner2Id: z.string().uuid().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.deal.create({
      data: { ...data, createdById: req.user!.id },
      include: { owner1: true, owner2: true },
    });
    await writeAuditLog({ tableName: 'deals', recordId: item.id, action: 'CREATE', changedById: req.user!.id });
    const owners = [item.owner1Id, item.owner2Id].filter(Boolean) as string[];
    for (const oid of owners) {
      if (oid !== req.user!.id) {
        await notifyUser(oid, 'Deal mới được giao', item.name, 'Bạn được giao một deal mới.', `/crm/deals/${item.id}`);
      }
    }
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/deals/:id', async (req, res, next) => {
  try {
    const existing = await prisma.deal.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError(404, 'Không tìm thấy');
    if (!canAccessStaffResource(req.user!.role, req.user!.id, existing)) throw new AppError(403, 'Không có quyền');
    const schema = z.object({
      name: z.string().optional(),
      stage: z.number().int().min(0).max(9).optional(),
      owner1Id: z.string().uuid().optional().nullable(),
      owner2Id: z.string().uuid().optional().nullable(),
      description: z.string().optional(),
      companyId: z.string().uuid().optional().nullable(),
      serviceId: z.string().uuid().optional().nullable(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.deal.update({
      where: { id: req.params.id },
      data,
      include: { owner1: true, owner2: true },
    });
    await writeAuditLog({ tableName: 'deals', recordId: item.id, action: 'UPDATE', changedById: req.user!.id, oldValues: { stage: existing.stage }, newValues: { stage: item.stage } });
    if (data.owner1Id && data.owner1Id !== existing.owner1Id) {
      await notifyUser(data.owner1Id, 'Deal được giao', item.name, 'Bạn được giao deal.', `/crm/deals/${item.id}`);
    }
    if (data.owner2Id && data.owner2Id !== existing.owner2Id) {
      await notifyUser(data.owner2Id, 'Deal được giao', item.name, 'Bạn được giao deal.', `/crm/deals/${item.id}`);
    }
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/deals/:id', async (req, res, next) => {
  try {
    await prisma.deal.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Recurring deals
router.get('/recurring-deals', async (req, res, next) => {
  try {
    const items = await prisma.recurringDeal.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/recurring-deals', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string(),
      companyId: z.string().uuid().optional(),
      recurrenceType: z.string().optional(),
      owner1Id: z.string().uuid().optional(),
      owner2Id: z.string().uuid().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.recurringDeal.create({ data: { ...data, createdById: req.user!.id } });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Cycles
router.get('/recurring-deals/:id/cycles', async (req, res, next) => {
  try {
    const items = await prisma.cycle.findMany({
      where: { recurringDealId: req.params.id },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/recurring-deals/:id/cycles', async (req, res, next) => {
  try {
    const schema = z.object({ name: z.string(), companyId: z.string().uuid().optional(), stage: z.number().optional() });
    const data = schema.parse(req.body);
    const item = await prisma.cycle.create({
      data: { ...data, recurringDealId: req.params.id, createdById: req.user!.id },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/cycles/:id', async (req, res, next) => {
  try {
    const item = await prisma.cycle.update({ where: { id: req.params.id }, data: req.body });
    res.json({ item });
  } catch (e) { next(e); }
});

export default router;
