import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import { useAuthStore } from '../../store/auth';
import toast from 'react-hot-toast';

export default function LeavePage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employeeId: '', leaveDays: 1, leaveFrom: '', leaveTo: '', content: '' });

  const { data } = useQuery({
    queryKey: ['leave'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/hr/leave-requests'),
  });

  const create = useMutation({
    mutationFn: () => api('/hr/leave-requests', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave'] }); toast.success('Đã gửi đơn'); setOpen(false); },
  });

  const review = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api(`/hr/leave-requests/${id}/review`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['leave'] }); toast.success('Đã xử lý'); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Đơn nghỉ phép" action={
        <button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Tạo đơn</button>
      } />
      <div className="space-y-3">
        {data?.items?.map((l) => {
          const emp = l.employee as { fullName: string };
          return (
            <div key={l.id as string} className="flex items-center justify-between rounded-xl border bg-white p-4">
              <div>
                <p className="font-medium">{emp?.fullName}</p>
                <p className="text-sm text-slate-500">{l.leaveDays as number} ngày · {String(l.content ?? '')}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={l.status as string} />
                {['admin', 'manager'].includes(user?.role ?? '') && l.status === 'pending' && (
                  <>
                    <button type="button" className="text-sm text-green-600" onClick={() => review.mutate({ id: l.id as string, status: 'approved' })}>Duyệt</button>
                    <button type="button" className="text-sm text-red-600" onClick={() => review.mutate({ id: l.id as string, status: 'rejected' })}>Từ chối</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Tạo đơn nghỉ phép">
        <div className="space-y-3">
          <FormField label="ID nhân viên" required>
            <input className={inputClass} value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
          </FormField>
          <FormField label="Số ngày"><input type="number" className={inputClass} value={form.leaveDays} onChange={(e) => setForm({ ...form, leaveDays: Number(e.target.value) })} /></FormField>
          <FormField label="Từ ngày"><input type="datetime-local" className={inputClass} value={form.leaveFrom} onChange={(e) => setForm({ ...form, leaveFrom: e.target.value })} /></FormField>
          <FormField label="Đến ngày"><input type="datetime-local" className={inputClass} value={form.leaveTo} onChange={(e) => setForm({ ...form, leaveTo: e.target.value })} /></FormField>
          <FormField label="Lý do"><textarea className={inputClass} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Gửi</button></div>
        </div>
      </Modal>
    </div>
  );
}
