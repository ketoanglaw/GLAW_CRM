import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import toast from 'react-hot-toast';

export default function CompaniesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ companyCode: '', name: '', taxCode: '', address: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['companies', search],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>(`/crm/companies?search=${search}`),
  });

  const create = useMutation({
    mutationFn: () => api('/crm/companies', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['companies'] }); toast.success('Đã tạo'); setOpen(false); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Công ty" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Thêm</button>} />
      <input className={`${inputClass} mb-4 max-w-sm`} placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading ? <p>Đang tải...</p> : data?.items?.map((c) => (
          <div key={c.id as string} className="rounded-xl border bg-white p-4 shadow-sm">
            <p className="font-semibold">{c.name as string}</p>
            <p className="text-xs text-slate-500">{c.companyCode as string}</p>
            <p className="mt-1 text-sm text-slate-600">{String(c.address ?? '')}</p>
          </div>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Thêm công ty">
        <div className="space-y-3">
          <FormField label="Mã công ty" required><input className={inputClass} value={form.companyCode} onChange={(e) => setForm({ ...form, companyCode: e.target.value })} /></FormField>
          <FormField label="Tên" required><input className={inputClass} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></FormField>
          <FormField label="Mã số thuế"><input className={inputClass} value={form.taxCode} onChange={(e) => setForm({ ...form, taxCode: e.target.value })} /></FormField>
          <FormField label="Địa chỉ"><input className={inputClass} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Lưu</button></div>
        </div>
      </Modal>
    </div>
  );
}
