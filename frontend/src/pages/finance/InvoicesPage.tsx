import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import { formatCurrency } from '../../utils/format';
import toast from 'react-hot-toast';

export default function InvoicesPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ invoiceType: 'standard', amount: 0, vatRate: 10 });

  const { data } = useQuery({
    queryKey: ['invoices', status],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>(`/finance/invoices${status ? `?status=${status}` : ''}`),
  });

  const create = useMutation({
    mutationFn: () => api('/finance/invoices', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); toast.success('Đã tạo invoice'); setOpen(false); },
  });

  const send = useMutation({
    mutationFn: (id: string) => api(`/finance/invoices/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'sent' }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['invoices'] }); toast.success('Đã gửi'); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Công nợ (Invoice)" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Tạo invoice</button>} />
      <div className="mb-4 flex gap-2">
        {['', 'draft', 'sent', 'overdue', 'paid'].map((s) => (
          <button key={s} type="button" onClick={() => setStatus(s)} className={`rounded-full px-3 py-1 text-sm ${status === s ? 'bg-glaw-primary text-white' : 'border'}`}>
            {s === '' ? 'Tất cả' : s}
          </button>
        ))}
      </div>
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-slate-50 text-left"><tr><th className="px-4 py-3">Mã</th><th className="px-4 py-3">Số tiền</th><th className="px-4 py-3">Còn lại</th><th className="px-4 py-3">Trạng thái</th><th></th></tr></thead>
        <tbody>{data?.items?.map((inv) => (
          <tr key={inv.id as string} className="border-t">
            <td className="px-4 py-3 font-mono text-xs">{inv.invoiceCode as string}</td>
            <td className="px-4 py-3">{formatCurrency(Number(inv.amount ?? 0))}</td>
            <td className="px-4 py-3">{formatCurrency(Number(inv.remainingDebt ?? 0))}</td>
            <td className="px-4 py-3"><StatusBadge status={inv.status as string} /></td>
            <td className="px-4 py-3 space-x-2">
              <Link to={`/finance/invoices/${inv.id}`} className="text-glaw-accent">Chi tiết</Link>
              {inv.status === 'draft' && <button type="button" className="text-xs text-blue-600" onClick={() => send.mutate(inv.id as string)}>Gửi</button>}
            </td>
          </tr>
        ))}</tbody>
      </table>
      <Modal open={open} onClose={() => setOpen(false)} title="Tạo invoice">
        <div className="space-y-3">
          <FormField label="Loại"><select className={inputClass} value={form.invoiceType} onChange={(e) => setForm({ ...form, invoiceType: e.target.value })}><option value="standard">Standard</option><option value="recurring">Recurring</option></select></FormField>
          <FormField label="Số tiền" required><input type="number" className={inputClass} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></FormField>
          <FormField label="VAT %"><input type="number" className={inputClass} value={form.vatRate} onChange={(e) => setForm({ ...form, vatRate: Number(e.target.value) })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Tạo</button></div>
        </div>
      </Modal>
    </div>
  );
}
