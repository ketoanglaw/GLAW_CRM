import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { formatCurrency } from '../../utils/format';

export default function QuotationsPage() {
  const { data } = useQuery({
    queryKey: ['quotations'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/finance/quotations'),
  });

  return (
    <div className="p-8">
      <PageHeader title="Báo giá" />
      <div className="space-y-2">
        {data?.items?.map((q) => (
          <div key={q.id as string} className="flex justify-between rounded-xl border bg-white px-4 py-3">
            <span className="text-sm">{(q.deal as { name?: string })?.name ?? '—'}</span>
            <span className="font-medium">{formatCurrency(Number(q.serviceFee))}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
