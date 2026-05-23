import { prisma } from '../utils/prisma.js';
import { queueEmail, buildEmailHtml } from './email.worker.js';

const APP_URL = process.env.FRONTEND_URL ?? 'http://localhost:5173';

export async function notifyUser(userId: string, subject: string, title: string, body: string, path?: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } });
  if (!user?.email) return;
  await queueEmail(
    user.email,
    `[GLAW] ${subject}`,
    buildEmailHtml(title, body, path ? `${APP_URL}${path}` : undefined),
  );
}

export async function notifyUsers(userIds: string[], subject: string, title: string, body: string, path?: string) {
  const unique = [...new Set(userIds.filter(Boolean))];
  await Promise.all(unique.map((id) => notifyUser(id, subject, title, body, path)));
}

export async function notifyByRole(
  roles: ('admin' | 'manager' | 'staff')[],
  subject: string,
  title: string,
  body: string,
  path?: string,
) {
  const users = await prisma.user.findMany({
    where: { role: { in: roles }, status: 'active' },
    select: { id: true, email: true },
  });
  for (const u of users) {
    await queueEmail(u.email, `[GLAW] ${subject}`, buildEmailHtml(title, body, path ? `${APP_URL}${path}` : undefined));
  }
}
