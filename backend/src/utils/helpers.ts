import type { Request } from 'express';
import type { Prisma, UserRole } from '@prisma/client';

export function parsePagination(req: Request) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  return { page, limit, skip, search };
}

export function paginated<T>(items: T[], total: number, page: number, limit: number) {
  return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
}

export function staffOwnerFilter(userId: string): Prisma.DealWhereInput {
  return { OR: [{ owner1Id: userId }, { owner2Id: userId }] };
}

export function staffCompanyFilter(userId: string): Prisma.CompanyWhereInput {
  return { OR: [{ owner1Id: userId }, { owner2Id: userId }] };
}

export function staffContactFilter(userId: string): Prisma.ContactWhereInput {
  return { OR: [{ owner1Id: userId }, { owner2Id: userId }] };
}

export function staffTaskFilter(userId: string): Prisma.TaskWhereInput {
  return {
    OR: [{ assigneeId: userId }, { supporterId: userId }, { createdById: userId }],
  };
}

export function canAccessStaffResource(
  role: UserRole,
  userId: string,
  owners: { owner1Id?: string | null; owner2Id?: string | null; assigneeId?: string | null; supporterId?: string | null; createdById?: string | null },
) {
  if (role !== 'staff') return true;
  return (
    owners.owner1Id === userId ||
    owners.owner2Id === userId ||
    owners.assigneeId === userId ||
    owners.supporterId === userId ||
    owners.createdById === userId
  );
}

export function decimalToNumber(v: unknown): number {
  if (v == null) return 0;
  return typeof v === 'number' ? v : Number(v);
}
