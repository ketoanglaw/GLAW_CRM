import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { formatCurrency, formatDate } from '../../utils/format';
import toast from 'react-hot-toast';

export default function CommissionsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['commissions'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/finance/partner-commissions'),
  });

  const markPaid = useMutation({
    mutationFn: (id: string) => api(`/finance/partner-commissions/${id}/pay`, { method: 'PATCH' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['commissions'] }); toast.success('Đã chi'); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Hoa hồng đối tác" />
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-slate-50 text-left"><tr><th className="px-4 py-3">Đối tác</th><th className="px-4 py-3">Số tiền</th><th className="px-4 py-3">Trạng thái</th><th></th></tr></thead>
        <tbody>{data?.items?.map((c) => {
          const partner = c.partner as { fullName: string };
          return (
            <tr key={c.id as string} className="border-t">
              <td className="px-4 py-3">{partner?.fullName}</td>
              <td className="px-4 py-3">{formatCurrency(Number(c.commissionAmount))}</td>
              <td className="px-4 py-3">{c.paidAt ? `Đã chi ${formatDate(c.paidAt as string)}` : 'Chưa chi'}</td>
              <td className="px-4 py-3">{!c.paidAt && <button type="button" className="text-green-600" onClick={() => markPaid.mutate(c.id as string)}>Đánh dấu đã chi</button>}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}
