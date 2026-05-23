import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import { DEAL_STAGES } from '../../constants/labels';
import toast from 'react-hot-toast';

export default function DealsPage() {
  const qc = useQueryClient();
  const [view, setView] = useState<'kanban' | 'list'>('kanban');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', stage: 0 });

  const { data } = useQuery({
    queryKey: ['deals'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/crm/deals?limit=100'),
  });

  const create = useMutation({
    mutationFn: () => api('/crm/deals', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['deals'] }); toast.success('Đã tạo deal'); setOpen(false); },
  });

  const updateStage = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: number }) =>
      api(`/crm/deals/${id}`, { method: 'PATCH', body: JSON.stringify({ stage }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['deals'] }),
  });

  const deals = data?.items ?? [];
  const byStage = Object.keys(DEAL_STAGES).map((s) => ({
    stage: Number(s),
    label: DEAL_STAGES[Number(s)],
    deals: deals.filter((d) => d.stage === Number(s)),
  }));

  return (
    <div className="p-8">
      <PageHeader
        title="Cơ hội (Deals)"
        action={
          <div className="flex gap-2">
            <button type="button" className={view === 'kanban' ? btnPrimary : btnSecondary} onClick={() => setView('kanban')}>Kanban</button>
            <button type="button" className={view === 'list' ? btnPrimary : btnSecondary} onClick={() => setView('list')}>Danh sách</button>
            <button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Deal mới</button>
          </div>
        }
      />

      {view === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {byStage.map(({ stage, label, deals: col }) => (
            <div key={stage} className="min-w-[220px] flex-shrink-0 rounded-xl bg-slate-100 p-3">
              <h3 className="mb-2 text-xs font-semibold uppercase text-slate-600">{label}</h3>
              <div className="space-y-2">
                {col.map((d) => (
                  <div key={d.id as string} className="rounded-lg border bg-white p-3 shadow-sm">
                    <Link to={`/crm/deals/${d.id}`} className="font-medium hover:text-glaw-accent">{d.name as string}</Link>
                    <p className="mt-1 text-xs text-slate-500">{(d.company as { name?: string })?.name}</p>
                    <div className="mt-2 flex gap-1">
                      {stage > 0 && <button type="button" className="text-xs text-slate-500" onClick={() => updateStage.mutate({ id: d.id as string, stage: stage - 1 })}>←</button>}
                      {stage < 9 && <button type="button" className="text-xs text-slate-500" onClick={() => updateStage.mutate({ id: d.id as string, stage: stage + 1 })}>→</button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <table className="w-full rounded-xl border bg-white text-sm">
          <thead className="bg-slate-50"><tr><th className="px-4 py-3 text-left">Tên</th><th className="px-4 py-3 text-left">Stage</th><th></th></tr></thead>
          <tbody>{deals.map((d) => (
            <tr key={d.id as string} className="border-t"><td className="px-4 py-3">{d.name as string}</td><td className="px-4 py-3">{DEAL_STAGES[d.stage as number]}</td><td className="px-4 py-3"><Link to={`/crm/deals/${d.id}`}>Chi tiết</Link></td></tr>
          ))}</tbody>
        </table>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Deal mới">
        <div className="space-y-3">
          <FormField label="Tên deal" required><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Tạo</button></div>
        </div>
      </Modal>
    </div>
  );
}
