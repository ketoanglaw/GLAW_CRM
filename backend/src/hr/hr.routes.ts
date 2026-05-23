import { z } from 'zod';
import { protectedRouter } from '../middleware/protected.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { parsePagination, paginated, decimalToNumber } from '../utils/helpers.js';
import { computePayroll, computeUnpaidLeaveAmount } from '../utils/computed.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { notifyUser, notifyByRole } from '../notifications/notify.service.js';

const router = protectedRouter();

const employeeSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  employeeCode: z.string().min(1).max(50),
  fullName: z.string().min(1).max(200),
  department: z.string().optional(),
  position: z.string().optional(),
  level: z.string().optional(),
  status: z.enum(['active', 'resigned', 'probation']).optional(),
  contractType: z.string().optional(),
  contractReviewDate: z.string().optional(),
  salaryReviewDate: z.string().optional(),
  phone: z.string().optional(),
  personalEmail: z.string().email().optional().or(z.literal('')),
  crmEmail: z.string().email().optional().or(z.literal('')),
  dateOfBirth: z.string().optional(),
  address: z.string().optional(),
  permanentAddress: z.string().optional(),
  idCardNumber: z.string().optional(),
  idCardIssuedDate: z.string().optional(),
  idCardIssuedBy: z.string().optional(),
});

// Employees
router.get('/employees', async (req, res, next) => {
  try {
    const { page, limit, skip, search } = parsePagination(req);
    const department = req.query.department as string | undefined;
    const status = req.query.status as string | undefined;
    const where = {
      deletedAt: null,
      ...(department ? { department } : {}),
      ...(status ? { status: status as 'active' | 'resigned' | 'probation' } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' as const } },
              { employeeCode: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, email: true, username: true } } },
      }),
      prisma.employee.count({ where }),
    ]);
    const in30 = new Date();
    in30.setDate(in30.getDate() + 30);
    const enriched = items.map((e) => ({
      ...e,
      contractExpiringSoon:
        e.contractReviewDate != null && new Date(e.contractReviewDate) <= in30,
    }));
    res.json(paginated(enriched, total, page, limit));
  } catch (e) { next(e); }
});

router.get('/employees/:id', async (req, res, next) => {
  try {
    const item = await prisma.employee.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        user: true,
        contracts: { orderBy: { startDate: 'desc' } },
        contractAppendices: { orderBy: { effectiveDate: 'desc' } },
        payrolls: { orderBy: { payPeriod: 'desc' }, take: 12 },
        leaveRequests: { orderBy: { createdAt: 'desc' }, take: 20 },
      },
    });
    if (!item) throw new AppError(404, 'Không tìm thấy nhân viên');
    const latestAppendix = item.contractAppendices[0];
    res.json({
      item,
      annualLeaveDays: latestAppendix?.annualLeaveDays ?? 0,
    });
  } catch (e) { next(e); }
});

router.post('/employees', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user!.role)) throw new AppError(403, 'Không có quyền');
    const data = employeeSchema.parse(req.body);
    const item = await prisma.employee.create({
      data: {
        ...data,
        contractReviewDate: data.contractReviewDate ? new Date(data.contractReviewDate) : undefined,
        salaryReviewDate: data.salaryReviewDate ? new Date(data.salaryReviewDate) : undefined,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
        idCardIssuedDate: data.idCardIssuedDate ? new Date(data.idCardIssuedDate) : undefined,
        personalEmail: data.personalEmail || null,
        crmEmail: data.crmEmail || null,
        createdById: req.user!.id,
      },
    });
    await writeAuditLog({ tableName: 'employees', recordId: item.id, action: 'CREATE', changedById: req.user!.id });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/employees/:id', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user!.role)) throw new AppError(403, 'Không có quyền');
    const data = employeeSchema.partial().parse(req.body);
    const item = await prisma.employee.update({
      where: { id: req.params.id },
      data: {
        ...data,
        contractReviewDate: data.contractReviewDate ? new Date(data.contractReviewDate) : undefined,
        salaryReviewDate: data.salaryReviewDate ? new Date(data.salaryReviewDate) : undefined,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : undefined,
        idCardIssuedDate: data.idCardIssuedDate ? new Date(data.idCardIssuedDate) : undefined,
      },
    });
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/employees/:id', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    await prisma.employee.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Contracts
router.post('/employees/:employeeId/contracts', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user!.role)) throw new AppError(403, 'Không có quyền');
    const schema = z.object({
      contractType: z.string(),
      contractNumber: z.string(),
      duration: z.string().optional(),
      reviewDate: z.string().optional(),
      startDate: z.string(),
      endDate: z.string().optional(),
      attachmentUrl: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.contract.create({
      data: {
        employeeId: req.params.employeeId,
        ...data,
        reviewDate: data.reviewDate ? new Date(data.reviewDate) : undefined,
        startDate: new Date(data.startDate),
        endDate: data.endDate ? new Date(data.endDate) : undefined,
        createdById: req.user!.id,
      },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Contract appendices
router.post('/contracts/:contractId/appendices', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user!.role)) throw new AppError(403, 'Không có quyền');
    const schema = z.object({
      employeeId: z.string().uuid(),
      department: z.string().optional(),
      position: z.string().optional(),
      level: z.string().optional(),
      baseSalary: z.number(),
      responsibilityAllowance: z.number().optional(),
      travelAllowance: z.number().optional(),
      socialInsurance: z.number().optional(),
      annualLeaveDays: z.number().int().optional(),
      effectiveDate: z.string(),
      attachmentUrl: z.string().optional(),
    });
    const data = schema.parse(req.body);
    await prisma.contractAppendix.updateMany({
      where: { contractId: req.params.contractId, status: 'active' },
      data: { status: 'superseded' },
    });
    const item = await prisma.contractAppendix.create({
      data: {
        contractId: req.params.contractId,
        ...data,
        effectiveDate: new Date(data.effectiveDate),
        createdById: req.user!.id,
      },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Payroll
router.get('/payroll', async (req, res, next) => {
  try {
    const payPeriod = req.query.payPeriod as string | undefined;
    const items = await prisma.payroll.findMany({
      where: payPeriod ? { payPeriod } : undefined,
      include: { employee: { select: { id: true, fullName: true, employeeCode: true } } },
      orderBy: { payPeriod: 'desc' },
    });
    res.json({
      items: items.map((p) => ({ ...p, ...computePayroll(p) })),
    });
  } catch (e) { next(e); }
});

router.post('/payroll', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const schema = z.object({
      employeeId: z.string().uuid(),
      payPeriod: z.string().regex(/^\d{4}-\d{2}$/),
      baseSalary: z.number().optional(),
      responsibilityAllowance: z.number().optional(),
      travelAllowance: z.number().optional(),
      salesCommission: z.number().optional(),
      companyBonus: z.number().optional(),
      socialInsurance: z.number().optional(),
      holidayBonus: z.number().optional(),
      revenuePenalty: z.number().optional(),
      advance: z.number().optional(),
      unpaidLeaveDays: z.number().int().optional(),
      personalIncomeTax: z.number().optional(),
    });
    const data = schema.parse(req.body);
    const base = data.baseSalary ?? 0;
    const unpaidLeaveAmount = computeUnpaidLeaveAmount(data.unpaidLeaveDays ?? 0, base);
    const item = await prisma.payroll.create({
      data: { ...data, unpaidLeaveAmount, createdById: req.user!.id },
      include: { employee: true },
    });
    res.status(201).json({ item: { ...item, ...computePayroll(item) } });
  } catch (e) { next(e); }
});

router.patch('/payroll/:id/approve', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin duyệt lương');
    const item = await prisma.payroll.update({
      where: { id: req.params.id },
      data: { approvalStatus: 'approved' },
      include: { employee: { include: { user: true } } },
    });
    await writeAuditLog({ tableName: 'payroll', recordId: item.id, action: 'UPDATE', changedById: req.user!.id, newValues: { approvalStatus: 'approved' } });
    if (item.employee.userId) {
      await notifyUser(
        item.employee.userId,
        'Bảng lương đã duyệt',
        `Lương tháng ${item.payPeriod}`,
        `Bảng lương tháng ${item.payPeriod} đã được duyệt.`,
        '/hr/payroll',
      );
    }
    res.json({ item });
  } catch (e) { next(e); }
});

router.patch('/payroll/:id/paid', async (req, res, next) => {
  try {
    if (req.user!.role !== 'admin') throw new AppError(403, 'Chỉ admin');
    const item = await prisma.payroll.update({
      where: { id: req.params.id },
      data: { approvalStatus: 'paid' },
    });
    res.json({ item });
  } catch (e) { next(e); }
});

// Leave requests
router.get('/leave-requests', async (req, res, next) => {
  try {
    const status = req.query.status as string | undefined;
    const items = await prisma.leaveRequest.findMany({
      where: status ? { status: status as 'pending' | 'approved' | 'rejected' } : undefined,
      include: { employee: true, approvedBy: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/leave-requests', async (req, res, next) => {
  try {
    const schema = z.object({
      employeeId: z.string().uuid(),
      content: z.string().optional(),
      leaveDays: z.number().positive(),
      leaveFrom: z.string(),
      leaveTo: z.string(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.leaveRequest.create({
      data: {
        ...data,
        leaveFrom: new Date(data.leaveFrom),
        leaveTo: new Date(data.leaveTo),
        createdById: req.user!.id,
      },
      include: { employee: true },
    });
    await notifyByRole(['manager', 'admin'], 'Đơn nghỉ phép mới', 'Đơn nghỉ phép chờ duyệt', `${item.employee.fullName} xin nghỉ ${data.leaveDays} ngày.`);
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/leave-requests/:id/review', async (req, res, next) => {
  try {
    if (!['admin', 'manager'].includes(req.user!.role)) throw new AppError(403, 'Không có quyền duyệt');
    const schema = z.object({ status: z.enum(['approved', 'rejected']) });
    const { status } = schema.parse(req.body);
    const item = await prisma.leaveRequest.update({
      where: { id: req.params.id },
      data: { status, approvedAt: new Date(), approvedById: req.user!.id },
      include: { employee: { include: { user: true } } },
    });
    if (item.employee.userId) {
      await notifyUser(
        item.employee.userId,
        status === 'approved' ? 'Nghỉ phép được duyệt' : 'Nghỉ phép bị từ chối',
        `Đơn nghỉ phép ${status === 'approved' ? 'đã duyệt' : 'bị từ chối'}`,
        item.content ?? '',
        '/hr/leave',
      );
    }
    res.json({ item });
  } catch (e) { next(e); }
});

// Attendance
router.get('/attendance', async (req, res, next) => {
  try {
    const userId = (req.query.userId as string) || req.user!.id;
    if (req.user!.role === 'staff' && userId !== req.user!.id) throw new AppError(403, 'Không có quyền');
    const items = await prisma.attendance.findMany({
      where: { userId },
      orderBy: { checkedAt: 'desc' },
      take: 100,
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/attendance/check', async (req, res, next) => {
  try {
    const schema = z.object({
      type: z.enum(['check_in', 'check_out']),
      latitude: z.number().optional(),
      longitude: z.number().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.attendance.create({
      data: { userId: req.user!.id, ...data },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Availability
router.get('/availability', async (req, res, next) => {
  try {
    const userId = (req.query.userId as string) || req.user!.id;
    const item = await prisma.availability.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ item: item ?? { status: 'available' } });
  } catch (e) { next(e); }
});

router.post('/availability', async (req, res, next) => {
  try {
    const schema = z.object({ status: z.enum(['available', 'busy', 'offline']) });
    const { status } = schema.parse(req.body);
    const item = await prisma.availability.create({
      data: { userId: req.user!.id, status },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

export default router;
