import { prisma } from './prisma.js';

export async function generateInvoiceCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  const last = await prisma.invoice.findFirst({
    where: { invoiceCode: { startsWith: prefix } },
    orderBy: { invoiceCode: 'desc' },
    select: { invoiceCode: true },
  });
  let next = 1;
  if (last) {
    const part = last.invoiceCode.split('-').pop();
    next = (parseInt(part ?? '0', 10) || 0) + 1;
  }
  return `${prefix}${String(next).padStart(5, '0')}`;
}
