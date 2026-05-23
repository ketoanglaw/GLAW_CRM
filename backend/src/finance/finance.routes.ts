import { z } from 'zod';
import { protectedRouter } from '../middleware/protected.js';
import { prisma } from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { parsePagination, paginated, decimalToNumber } from '../utils/helpers.js';
import { computeVat, computeInvoiceTotals } from '../utils/computed.js';
import { generateInvoiceCode } from '../utils/invoiceCode.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { notifyUser, notifyByRole } from '../notifications/notify.service.js';

const router = protectedRouter();

// Quotations
router.get('/quotations', async (req, res, next) => {
  try {
    const dealId = req.query.dealId as string | undefined;
    const items = await prisma.quotation.findMany({
      where: dealId ? { dealId } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { deal: { select: { name: true } } },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/quotations', async (req, res, next) => {
  try {
    const schema = z.object({
      quoteType: z.enum(['deal', 'cycle']),
      dealId: z.string().uuid().optional(),
      cycleId: z.string().uuid().optional(),
      companyId: z.string().uuid().optional(),
      contactId: z.string().uuid().optional(),
      serviceId: z.string().uuid().optional(),
      notes: z.string().optional(),
      serviceFee: z.number().positive(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.quotation.create({
      data: { ...data, createdById: req.user!.id },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

// Invoices
router.get('/invoices', async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req);
    const status = req.query.status as string | undefined;
    const where = {
      deletedAt: null,
      ...(status ? { status: status as 'draft' | 'sent' | 'paid' | 'overdue' } : {}),
    };
    const [raw, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { deal: { select: { name: true } } },
      }),
      prisma.invoice.count({ where }),
    ]);
    const items = await Promise.all(
      raw.map(async (inv) => {
        const payments = await prisma.payment.aggregate({
          where: { dealId: inv.dealId ?? undefined, confirmationStatus: 'confirmed' },
          _sum: { amount: true },
        });
        const amount = decimalToNumber(inv.amount);
        const vatAmount = decimalToNumber(inv.vatAmount);
        const paid = decimalToNumber(payments._sum.amount);
        return { ...inv, ...computeInvoiceTotals(amount, vatAmount, paid) };
      }),
    );
    res.json(paginated(items, total, page, limit));
  } catch (e) { next(e); }
});

router.get('/invoices/:id', async (req, res, next) => {
  try {
    const item = await prisma.invoice.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { deal: true, quotation: true },
    });
    if (!item) throw new AppError(404, 'Không tìm thấy');
    const payments = await prisma.payment.findMany({
      where: { dealId: item.dealId ?? undefined },
      orderBy: { createdAt: 'desc' },
    });
    const confirmed = payments
      .filter((p) => p.confirmationStatus === 'confirmed')
      .reduce((s, p) => s + decimalToNumber(p.amount), 0);
    const amount = decimalToNumber(item.amount);
    const vatAmount = decimalToNumber(item.vatAmount);
    res.json({ item, payments, ...computeInvoiceTotals(amount, vatAmount, confirmed) });
  } catch (e) { next(e); }
});

router.post('/invoices', async (req, res, next) => {
  try {
    const schema = z.object({
      invoiceType: z.enum(['standard', 'recurring']),
      dealId: z.string().uuid().optional(),
      cycleId: z.string().uuid().optional(),
      companyId: z.string().uuid().optional(),
      contactId: z.string().uuid().optional(),
      quotationId: z.string().uuid().optional(),
      serviceId: z.string().uuid().optional(),
      amount: z.number().positive(),
      vatRate: z.number().min(0).default(0),
      quoteDate: z.string().optional(),
      billingPeriod: z.string().optional(),
      notes: z.string().optional(),
      partnerName: z.string().optional(),
      partnerCommission: z.number().optional(),
    });
    const data = schema.parse(req.body);
    const vatAmount = computeVat(data.amount, data.vatRate);
    const invoiceCode = await generateInvoiceCode();
    const item = await prisma.invoice.create({
      data: {
        ...data,
        invoiceCode,
        vatAmount,
        quoteDate: data.quoteDate ? new Date(data.quoteDate) : undefined,
        createdById: req.user!.id,
      },
    });
    await writeAuditLog({ tableName: 'invoices', recordId: item.id, action: 'CREATE', changedById: req.user!.id });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/invoices/:id', async (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['draft', 'sent', 'paid', 'overdue']).optional(),
      amount: z.number().optional(),
      vatRate: z.number().optional(),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const existing = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError(404, 'Không tìm thấy');

    const updateData: Record<string, unknown> = { ...data };
    if (data.amount != null || data.vatRate != null) {
      const amount = data.amount ?? decimalToNumber(existing.amount);
      const vatRate = data.vatRate ?? decimalToNumber(existing.vatRate);
      updateData.vatAmount = computeVat(amount, vatRate);
      if (data.amount != null) updateData.amount = data.amount;
      if (data.vatRate != null) updateData.vatRate = data.vatRate;
    }

    const item = await prisma.invoice.update({ where: { id: req.params.id }, data: updateData });

    if (data.status === 'sent') {
      await notifyByRole(['admin', 'manager'], 'Invoice đã gửi', `Invoice ${item.invoiceCode}`, 'Invoice mới được gửi.');
      if (item.createdById) {
        await notifyUser(item.createdById, 'Invoice đã gửi', item.invoiceCode, 'Invoice đã được gửi.', `/finance/invoices/${item.id}`);
      }
    }

    await writeAuditLog({ tableName: 'invoices', recordId: item.id, action: 'UPDATE', changedById: req.user!.id, newValues: data });
    res.json({ item });
  } catch (e) { next(e); }
});

router.delete('/invoices/:id', async (req, res, next) => {
  try {
    await prisma.invoice.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Payments
router.get('/payments', async (req, res, next) => {
  try {
    const dealId = req.query.dealId as string | undefined;
    const items = await prisma.payment.findMany({
      where: dealId ? { dealId } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/payments', async (req, res, next) => {
  try {
    const schema = z.object({
      quotationId: z.string().uuid().optional(),
      dealId: z.string().uuid().optional(),
      cycleId: z.string().uuid().optional(),
      amount: z.number().positive(),
      paymentType: z.enum(['bank_transfer', 'cash', 'other']),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.payment.create({
      data: { ...data, createdById: req.user!.id },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/payments/:id/confirm', async (req, res, next) => {
  try {
    const item = await prisma.payment.update({
      where: { id: req.params.id },
      data: { confirmationStatus: 'confirmed', confirmedAt: new Date(), confirmedById: req.user!.id },
    });
    if (item.dealId) {
      const invoices = await prisma.invoice.findMany({
        where: { dealId: item.dealId, deletedAt: null, status: { in: ['sent', 'overdue'] } },
      });
      for (const inv of invoices) {
        const payments = await prisma.payment.aggregate({
          where: { dealId: item.dealId, confirmationStatus: 'confirmed' },
          _sum: { amount: true },
        });
        const total = decimalToNumber(inv.amount) + decimalToNumber(inv.vatAmount);
        if (decimalToNumber(payments._sum.amount) >= total) {
          await prisma.invoice.update({ where: { id: inv.id }, data: { status: 'paid' } });
        }
      }
    }
    if (item.createdById) {
      await notifyUser(item.createdById, 'Thanh toán xác nhận', 'Thanh toán đã xác nhận', `Số tiền: ${decimalToNumber(item.amount)}`, '/finance/payments');
    }
    await notifyByRole(['admin', 'manager'], 'Thanh toán xác nhận', 'Thanh toán mới', 'Có thanh toán được xác nhận.');
    res.json({ item });
  } catch (e) { next(e); }
});

// Partner commissions
router.get('/partner-commissions', async (_req, res, next) => {
  try {
    const items = await prisma.partnerCommission.findMany({
      orderBy: { createdAt: 'desc' },
      include: { partner: { select: { fullName: true } } },
    });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post('/partner-commissions', async (req, res, next) => {
  try {
    const schema = z.object({
      partnerId: z.string().uuid(),
      commissionAmount: z.number().positive(),
      dealId: z.string().uuid().optional(),
      cycleId: z.string().uuid().optional(),
      quotationId: z.string().uuid().optional(),
      notes: z.string().optional(),
    });
    const data = schema.parse(req.body);
    const item = await prisma.partnerCommission.create({
      data: { ...data, createdById: req.user!.id },
    });
    res.status(201).json({ item });
  } catch (e) { next(e); }
});

router.patch('/partner-commissions/:id/pay', async (req, res, next) => {
  try {
    const item = await prisma.partnerCommission.update({
      where: { id: req.params.id },
      data: { paidAt: new Date() },
    });
    res.json({ item });
  } catch (e) { next(e); }
});

export default router;
