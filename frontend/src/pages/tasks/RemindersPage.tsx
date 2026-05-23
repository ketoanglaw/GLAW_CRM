import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import { formatDate } from '../../utils/format';
import toast from 'react-hot-toast';

export default function RemindersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', remindAt: '' });

  const { data } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/operations/reminders'),
  });

  const create = useMutation({
    mutationFn: () => api('/operations/reminders', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['reminders'] }); toast.success('Đã tạo'); setOpen(false); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Nhắc nhở" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Nhắc nhở</button>} />
      <div className="space-y-2">
        {data?.items?.map((r) => (
          <div key={r.id as string} className={`flex justify-between rounded-xl border bg-white p-4 ${r.dueSoon ? 'border-amber-300' : ''}`}>
            <div><p className="font-medium">{r.title as string}</p><p className="text-sm text-slate-500">{formatDate(r.remindAt as string)}</p></div>
            <StatusBadge status={r.status as string} />
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Tạo nhắc nhở">
        <div className="space-y-3">
          <FormField label="Tiêu đề" required><input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <FormField label="Thời gian"><input type="datetime-local" className={inputClass} value={form.remindAt} onChange={(e) => setForm({ ...form, remindAt: e.target.value })} /></FormField>
          <FormField label="Nội dung"><textarea className={inputClass} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Lưu</button></div>
        </div>
      </Modal>
    </div>
  );
}
