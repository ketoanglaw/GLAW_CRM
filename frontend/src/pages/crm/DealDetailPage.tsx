import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { DEAL_STAGES } from '../../constants/labels';
import { btnPrimary } from '../../components/forms/FormField';
import toast from 'react-hot-toast';

export default function DealDetailPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ['deal', id],
    queryFn: () => api<{ item: Record<string, unknown> }>(`/crm/deals/${id}`),
  });

  const updateStage = useMutation({
    mutationFn: (stage: number) => api(`/crm/deals/${id}`, { method: 'PATCH', body: JSON.stringify({ stage }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deal', id] }); toast.success('Đã cập nhật stage'); },
  });

  const deal = data?.item;
  if (!deal) return <div className="p-8">Đang tải...</div>;

  return (
    <div className="p-8">
      <PageHeader title={deal.name as string} subtitle={`Stage: ${DEAL_STAGES[deal.stage as number]}`} />
      <div className="mb-6 flex gap-2">
        <button type="button" className={btnPrimary} onClick={() => updateStage.mutate(6)}>Đánh dấu Thắng (Đã ký)</button>
        <button type="button" className="rounded-lg border px-4 py-2 text-sm" onClick={() => updateStage.mutate(9)}>Hoàn thành</button>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-6">
          <h2 className="mb-3 font-semibold">Báo giá</h2>
          {((deal.quotations as Record<string, unknown>[]) ?? []).map((q) => (
            <div key={q.id as string} className="border-t py-2 text-sm">{Number(q.serviceFee).toLocaleString('vi-VN')} ₫</div>
          ))}
        </section>
        <section className="rounded-xl border bg-white p-6">
          <h2 className="mb-3 font-semibold">Task</h2>
          {((deal.tasks as Record<string, unknown>[]) ?? []).map((t) => (
            <div key={t.id as string} className="border-t py-2 text-sm">{t.name as string}</div>
          ))}
        </section>
        <section className="rounded-xl border bg-white p-6 lg:col-span-2">
          <h2 className="mb-3 font-semibold">Hoạt động</h2>
          {((deal.activities as Record<string, unknown>[]) ?? []).map((a) => (
            <div key={a.id as string} className="flex gap-3 border-t py-2 text-sm">
              <StatusBadge status={a.activityType as string} />
              <span>{String(a.content ?? '')}</span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
