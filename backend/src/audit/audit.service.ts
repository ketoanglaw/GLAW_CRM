import type { AuditAction, Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma.js';

export async function writeAuditLog(params: {
  tableName: string;
  recordId: string;
  action: AuditAction;
  changedById?: string;
  oldValues?: Prisma.InputJsonValue;
  newValues?: Prisma.InputJsonValue;
}) {
  return prisma.auditLog.create({ data: params });
}
