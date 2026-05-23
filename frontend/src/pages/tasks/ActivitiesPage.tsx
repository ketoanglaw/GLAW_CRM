import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import toast from 'react-hot-toast';

export default function ActivitiesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ activityType: 'call', content: '', dealId: '' });

  const { data } = useQuery({
    queryKey: ['activities'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/operations/activities'),
  });

  const create = useMutation({
    mutationFn: () => api('/operations/activities', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['activities'] }); toast.success('Đã ghi'); setOpen(false); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Hoạt động" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Ghi hoạt động</button>} />
      <div className="space-y-2">
        {data?.items?.map((a) => (
          <div key={a.id as string} className="flex items-start gap-3 rounded-xl border bg-white p-4">
            <StatusBadge status={a.activityType as string} />
            <div><p className="text-sm">{String(a.content ?? '')}</p><p className="text-xs text-slate-400">{(a.deal as { name?: string })?.name}</p></div>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Ghi hoạt động">
        <div className="space-y-3">
          <FormField label="Loại"><select className={inputClass} value={form.activityType} onChange={(e) => setForm({ ...form, activityType: e.target.value })}><option value="call">Gọi</option><option value="meeting">Họp</option><option value="email">Email</option><option value="note">Ghi chú</option></select></FormField>
          <FormField label="Deal ID"><input className={inputClass} value={form.dealId} onChange={(e) => setForm({ ...form, dealId: e.target.value })} /></FormField>
          <FormField label="Nội dung"><textarea className={inputClass} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Lưu</button></div>
        </div>
      </Modal>
    </div>
  );
}
