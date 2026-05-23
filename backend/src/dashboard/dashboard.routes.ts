import { Router } from 'express';
import { prisma } from '../utils/prisma.js';
import { authenticate, attachUserFromDb } from '../middleware/auth.js';
import {
  staffOwnerFilter,
  staffTaskFilter,
} from '../utils/helpers.js';

const router = Router();
router.use(authenticate, attachUserFromDb());

router.get('/summary', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const isStaff = req.user!.role === 'staff';

    const dealWhere = isStaff
      ? { deletedAt: null, stage: { lt: 9 }, ...staffOwnerFilter(userId) }
      : { deletedAt: null, stage: { lt: 9 } };

    const taskWhere = isStaff
      ? { stage: { lt: 3 }, ...staffTaskFilter(userId) }
      : { stage: { lt: 3 } };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const inTwoDays = new Date(today);
    inTwoDays.setDate(inTwoDays.getDate() + 2);

    const [openDeals, dueSoonTasks, overdueInvoices, todayReminders, recentNotifications] =
      await Promise.all([
        prisma.deal.count({ where: dealWhere }),
        prisma.task.count({
          where: { ...taskWhere, deadline: { lte: inTwoDays, gte: today } },
        }),
        prisma.invoice.count({ where: { deletedAt: null, status: 'overdue' } }),
        prisma.reminder.count({
          where: {
            status: 'pending',
            remindAt: { gte: today, lt: new Date(today.getTime() + 86400000) },
            ...(isStaff ? { createdById: userId } : {}),
          },
        }),
        prisma.emailQueue.findMany({
          where: { recipientEmail: req.user!.email },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { id: true, subject: true, status: true, createdAt: true },
        }),
      ]);

    const availability = await prisma.availability.findFirst({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    const lastAttendance = await prisma.attendance.findFirst({
      where: { userId },
      orderBy: { checkedAt: 'desc' },
    });

    res.json({
      openDeals,
      dueSoonTasks,
      overdueInvoices,
      todayReminders,
      availability: availability?.status ?? 'available',
      lastAttendance,
      recentNotifications,
    });
  } catch (e) {
    next(e);
  }
});

export default router;
