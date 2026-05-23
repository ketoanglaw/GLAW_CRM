import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import toast from 'react-hot-toast';

export default function ContactsPage() {
  const qc = useQueryClient();
  const [type, setType] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ contactCode: '', fullName: '', email: '', phone: '', type: 'customer' });

  const { data } = useQuery({
    queryKey: ['contacts', type],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>(`/crm/contacts${type ? `?type=${type}` : ''}`),
  });

  const create = useMutation({
    mutationFn: () => api('/crm/contacts', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); toast.success('Đã tạo'); setOpen(false); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Liên hệ" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Thêm</button>} />
      <div className="mb-4 flex gap-2">
        {['', 'customer', 'partner', 'other'].map((t) => (
          <button key={t} type="button" onClick={() => setType(t)} className={`rounded-full px-3 py-1 text-sm ${type === t ? 'bg-glaw-primary text-white' : 'border'}`}>
            {t === '' ? 'Tất cả' : t === 'customer' ? 'Khách hàng' : t === 'partner' ? 'Đối tác' : 'Khác'}
          </button>
        ))}
      </div>
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-slate-50 text-left"><tr><th className="px-4 py-3">Mã</th><th className="px-4 py-3">Tên</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Loại</th></tr></thead>
        <tbody>{data?.items?.map((c) => (
          <tr key={c.id as string} className="border-t"><td className="px-4 py-3">{c.contactCode as string}</td><td className="px-4 py-3">{c.fullName as string}</td><td className="px-4 py-3">{String(c.email ?? '—')}</td><td className="px-4 py-3"><StatusBadge status={c.type as string} /></td></tr>
        ))}</tbody>
      </table>
      <Modal open={open} onClose={() => setOpen(false)} title="Thêm liên hệ">
        <div className="space-y-3">
          <FormField label="Mã" required><input className={inputClass} value={form.contactCode} onChange={(e) => setForm({ ...form, contactCode: e.target.value })} /></FormField>
          <FormField label="Họ tên" required><input className={inputClass} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></FormField>
          <FormField label="Email"><input className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Loại"><select className={inputClass} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="customer">Khách hàng</option><option value="partner">Đối tác</option><option value="other">Khác</option></select></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Lưu</button></div>
        </div>
      </Modal>
    </div>
  );
}
