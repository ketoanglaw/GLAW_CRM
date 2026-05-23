import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency } from '../../utils/format';
import toast from 'react-hot-toast';

export default function PaymentsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['payments'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/finance/payments'),
  });

  const confirm = useMutation({
    mutationFn: (id: string) => api(`/finance/payments/${id}/confirm`, { method: 'PATCH' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payments'] }); toast.success('Đã xác nhận'); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Thanh toán" />
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-slate-50 text-left"><tr><th className="px-4 py-3">Số tiền</th><th className="px-4 py-3">Loại</th><th className="px-4 py-3">Trạng thái</th><th></th></tr></thead>
        <tbody>{data?.items?.map((p) => (
          <tr key={p.id as string} className="border-t">
            <td className="px-4 py-3">{formatCurrency(Number(p.amount))}</td>
            <td className="px-4 py-3">{p.paymentType as string}</td>
            <td className="px-4 py-3"><StatusBadge status={p.confirmationStatus as string} /></td>
            <td className="px-4 py-3">{p.confirmationStatus === 'pending' && (
              <button type="button" className="text-sm text-green-600" onClick={() => confirm.mutate(p.id as string)}>Xác nhận</button>
            )}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
