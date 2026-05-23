import nodemailer from 'nodemailer';
import { prisma } from '../utils/prisma.js';

let interval: ReturnType<typeof setInterval> | null = null;

function getTransporter() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function queueEmail(recipientEmail: string, subject: string, htmlBody: string) {
  return prisma.emailQueue.create({
    data: { recipientEmail, subject, htmlBody },
  });
}

export function buildEmailHtml(title: string, body: string, actionUrl?: string) {
  const button = actionUrl
    ? `<p><a href="${actionUrl}" style="background:#1e3a5f;color:#fff;padding:12px 24px;text-decoration:none;border-radius:6px;display:inline-block">Xem chi tiết</a></p>`
    : '';
  return `<!DOCTYPE html><html><body style="font-family:sans-serif;color:#333;max-width:600px;margin:0 auto">
    <div style="background:#1e3a5f;padding:20px;text-align:center"><h1 style="color:#fff;margin:0">GLAW</h1></div>
    <div style="padding:24px"><h2>${title}</h2><p>${body}</p>${button}</div>
    <div style="padding:16px;background:#f5f5f5;font-size:12px;color:#666;text-align:center">Email tự động từ hệ thống GLAW</div>
  </body></html>`;
}

async function processQueue() {
  const transporter = getTransporter();
  const pending = await prisma.emailQueue.findMany({
    where: { status: 'pending', retryCount: { lt: 3 } },
    take: 10,
    orderBy: { createdAt: 'asc' },
  });

  for (const item of pending) {
    try {
      if (transporter) {
        await transporter.sendMail({
          from: process.env.SMTP_FROM ?? 'noreply@glaw.local',
          to: item.recipientEmail,
          subject: item.subject,
          html: item.htmlBody,
        });
      } else if (process.env.NODE_ENV === 'development') {
        console.log(`[email] To: ${item.recipientEmail} | ${item.subject}`);
      }
      await prisma.emailQueue.update({
        where: { id: item.id },
        data: { status: 'sent', sentAt: new Date() },
      });
    } catch (err) {
      console.error('Email send failed:', err);
      await prisma.emailQueue.update({
        where: { id: item.id },
        data: { retryCount: { increment: 1 }, status: 'failed' },
      });
    }
  }
}

export function startEmailWorker() {
  if (interval) return;
  interval = setInterval(() => {
    processQueue().catch(console.error);
  }, 30_000);
  processQueue().catch(console.error);
}
