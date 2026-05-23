import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency } from '../../utils/format';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { data } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => api<{ item: Record<string, unknown>; payments: unknown[]; remainingDebt: number; totalInvoice: number }>(`/finance/invoices/${id}`),
  });

  const inv = data?.item;
  if (!inv) return <div className="p-8">Đang tải...</div>;

  return (
    <div className="p-8">
      <PageHeader title={inv.invoiceCode as string} />
      <div className="mb-4"><StatusBadge status={inv.status as string} /></div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Tổng</p><p className="text-xl font-bold">{formatCurrency(data?.totalInvoice ?? 0)}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">VAT</p><p className="text-xl font-bold">{formatCurrency(Number(inv.vatAmount ?? 0))}</p></div>
        <div className="rounded-xl border bg-white p-4"><p className="text-sm text-slate-500">Còn phải thu</p><p className="text-xl font-bold text-red-600">{formatCurrency(data?.remainingDebt ?? 0)}</p></div>
      </div>
      <section className="mt-6 rounded-xl border bg-white p-6">
        <h2 className="mb-3 font-semibold">Thanh toán</h2>
        {(data?.payments as Record<string, unknown>[])?.map((p) => (
          <div key={p.id as string} className="flex justify-between border-t py-2 text-sm">
            <span>{formatCurrency(Number(p.amount))}</span>
            <StatusBadge status={p.confirmationStatus as string} />
          </div>
        ))}
      </section>
    </div>
  );
}
