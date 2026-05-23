import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import { TASK_STAGES } from '../../constants/labels';
import toast from 'react-hot-toast';

export default function TasksPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', deadline: '' });

  const { data } = useQuery({
    queryKey: ['tasks'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/operations/tasks'),
  });

  const create = useMutation({
    mutationFn: () => api('/operations/tasks', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks'] }); toast.success('Đã tạo task'); setOpen(false); },
  });

  const updateStage = useMutation({
    mutationFn: ({ id, stage }: { id: string; stage: number }) =>
      api(`/operations/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ stage }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const tasks = data?.items ?? [];
  const columns = Object.keys(TASK_STAGES).map((s) => ({
    stage: Number(s),
    label: TASK_STAGES[Number(s)],
    tasks: tasks.filter((t) => t.stage === Number(s)),
  }));

  return (
    <div className="p-8">
      <PageHeader title="Task board" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Task mới</button>} />
      <div className="flex gap-3 overflow-x-auto">
        {columns.map(({ stage, label, tasks: col }) => (
          <div key={stage} className="min-w-[200px] rounded-xl bg-slate-100 p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase">{label}</h3>
            {col.map((t) => {
              const progress = t.subtaskProgress as { done: number; total: number } | null;
              const overdue = Boolean(t.deadline && new Date(t.deadline as string) < new Date() && stage < 3);
              return (
                <div key={t.id as string} className={`mb-2 rounded-lg border bg-white p-3 ${overdue ? 'border-red-300' : ''}`}>
                  <p className="text-sm font-medium">{t.name as string}</p>
                  {progress ? <div className="mt-1 h-1.5 rounded bg-slate-200"><div className="h-full rounded bg-green-500" style={{ width: `${(progress.done / progress.total) * 100}%` }} /></div> : null}
                  {overdue && <span className="text-xs text-red-600">Quá hạn</span>}
                  {stage < 4 && <button type="button" className="mt-1 text-xs text-blue-600" onClick={() => updateStage.mutate({ id: t.id as string, stage: stage + 1 })}>Tiến →</button>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Task mới">
        <div className="space-y-3">
          <FormField label="Tên" required><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Deadline"><input type="date" className={inputClass} value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Tạo</button></div>
        </div>
      </Modal>
    </div>
  );
}
