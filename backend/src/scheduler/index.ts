import cron from 'node-cron';
import { prisma } from '../utils/prisma.js';
import { queueEmail, buildEmailHtml } from '../notifications/email.worker.js';
import { notifyUser, notifyByRole } from '../notifications/notify.service.js';

export function startScheduler() {
  // Reminders every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    const due = await prisma.reminder.findMany({
      where: { status: 'pending', remindAt: { lte: new Date() } },
      take: 50,
    });
    for (const r of due) {
      const creator = await prisma.user.findUnique({ where: { id: r.createdById } });
      if (creator?.email) {
        await queueEmail(
          creator.email,
          `[GLAW] Nhắc nhở: ${r.title}`,
          buildEmailHtml(r.title, r.content ?? 'Nhắc nhở đến hạn'),
        );
      }
      await prisma.reminder.update({ where: { id: r.id }, data: { status: 'sent' } });
    }
  });

  // Daily 08:00
  cron.schedule('0 8 * * *', async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const in30 = new Date(today);
    in30.setDate(in30.getDate() + 30);
    const in7 = new Date(today);
    in7.setDate(in7.getDate() + 7);
    const in2 = new Date(today);
    in2.setDate(in2.getDate() + 2);

    // Contract expiry warning
    const expiring = await prisma.contract.findMany({
      where: { status: 'active', reviewDate: { lte: in30 } },
      include: { employee: true },
    });
    for (const c of expiring) {
      await notifyByRole(
        ['admin', 'manager'],
        'Hợp đồng sắp hết hạn',
        c.employee.fullName,
        `Hợp đồng ${c.contractNumber} cần xem xét.`,
        '/hr/employees',
      );
    }

    // Invoice overdue: quote_date + 30 < today AND status=sent
    const overdueInvoices = await prisma.invoice.findMany({
      where: {
        deletedAt: null,
        status: 'sent',
        quoteDate: { lt: new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000) },
      },
    });
    for (const inv of overdueInvoices) {
      await prisma.invoice.update({ where: { id: inv.id }, data: { status: 'overdue' } });
      await notifyByRole(['admin', 'manager'], 'Invoice quá hạn', inv.invoiceCode, 'Invoice đã quá hạn thanh toán.', '/finance/invoices');
    }

    // Invoice due in 7 days reminder
    const dueSoonInvoices = await prisma.invoice.findMany({
      where: {
        deletedAt: null,
        status: 'sent',
        quoteDate: { gte: today, lte: in7 },
      },
    });
    for (const inv of dueSoonInvoices) {
      await notifyByRole(['admin', 'manager'], 'Invoice sắp đến hạn', inv.invoiceCode, 'Invoice sắp đến hạn trong 7 ngày.', '/finance/invoices');
    }

    // Deal inactive 7 days
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const deals = await prisma.deal.findMany({
      where: { deletedAt: null, stage: { lt: 9 } },
      include: { activities: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    for (const d of deals) {
      const lastActivity = d.activities[0];
      if (!lastActivity || lastActivity.createdAt < sevenDaysAgo) {
        if (d.owner1Id) {
          await notifyUser(d.owner1Id, 'Deal cần follow-up', d.name, 'Deal không có hoạt động trong 7 ngày.', `/crm/deals/${d.id}`);
        }
        await prisma.reminder.create({
          data: {
            title: `Follow-up: ${d.name}`,
            dealId: d.id,
            remindAt: new Date(),
            createdById: d.owner1Id ?? d.createdById!,
            content: 'Deal không có hoạt động 7 ngày',
          },
        });
      }
    }

    // Task due in 2 days
    const tasksDueSoon = await prisma.task.findMany({
      where: { stage: { lt: 3 }, deadline: { lte: in2, gte: today } },
    });
    for (const t of tasksDueSoon) {
      if (t.assigneeId) {
        await notifyUser(t.assigneeId, 'Task sắp hết hạn', t.name, 'Task sắp đến hạn trong 2 ngày.', `/tasks/${t.id}`);
      }
    }

    // Overdue tasks
    const overdueTasks = await prisma.task.findMany({
      where: { stage: { lt: 3 }, deadline: { lt: today } },
    });
    for (const t of overdueTasks) {
      if (t.assigneeId) {
        await notifyUser(t.assigneeId, 'Task quá hạn', t.name, 'Task đã quá hạn.', `/tasks/${t.id}`);
      }
      if (t.deadline) {
        const daysLate = Math.floor((today.getTime() - t.deadline.getTime()) / (24 * 60 * 60 * 1000));
        if (daysLate > 3) {
          await notifyByRole(['manager'], 'Task quá hạn leo thang', t.name, `Task quá hạn ${daysLate} ngày.`, `/tasks/${t.id}`);
        }
      }
    }
  });

  // Monday 08:00 - deal no progress 14 days
  cron.schedule('0 8 * * 1', async () => {
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const deals = await prisma.deal.findMany({
      where: { deletedAt: null, stage: { lt: 9 }, updatedAt: { lt: twoWeeksAgo } },
    });
    for (const d of deals) {
      const ids = [d.owner1Id, d.owner2Id].filter(Boolean) as string[];
      for (const uid of ids) {
        await notifyUser(uid, 'Deal không tiến triển', d.name, 'Stage không đổi trong 14 ngày.', `/crm/deals/${d.id}`);
      }
      await notifyByRole(['manager'], 'Deal không tiến triển', d.name, 'Cảnh báo deal không tiến triển.');
    }
  });

  // Midnight: expire contracts
  cron.schedule('0 0 * * *', async () => {
    await prisma.contract.updateMany({
      where: { status: 'active', endDate: { lt: new Date() } },
      data: { status: 'expired' },
    });

    // Monthly payroll draft on 1st
    const now = new Date();
    if (now.getDate() === 1) {
      const payPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const employees = await prisma.employee.findMany({
        where: { status: 'active', deletedAt: null },
        include: {
          contractAppendices: { where: { status: 'active' }, orderBy: { effectiveDate: 'desc' }, take: 1 },
        },
      });
      for (const emp of employees) {
        const appendix = emp.contractAppendices[0];
        const exists = await prisma.payroll.findUnique({
          where: { employeeId_payPeriod: { employeeId: emp.id, payPeriod } },
        });
        if (!exists) {
          await prisma.payroll.create({
            data: {
              employeeId: emp.id,
              payPeriod,
              baseSalary: appendix?.baseSalary ?? 0,
              responsibilityAllowance: appendix?.responsibilityAllowance ?? 0,
              travelAllowance: appendix?.travelAllowance ?? 0,
              socialInsurance: appendix?.socialInsurance ?? 0,
            },
          });
        }
      }
    }
  });

  console.log('Scheduler started');
}
