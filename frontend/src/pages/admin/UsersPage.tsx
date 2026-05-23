import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import { ROLE_LABELS } from '../../constants/labels';
import toast from 'react-hot-toast';

export default function UsersPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', fullName: '', email: '', role: 'staff' });

  const { data } = useQuery({
    queryKey: ['users'],
    queryFn: () => api<{ users: Array<Record<string, unknown>> }>('/users'),
  });

  const create = useMutation({
    mutationFn: () => api('/users', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('Đã tạo user'); setOpen(false); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Quản lý người dùng" action={<button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Tạo tài khoản</button>} />
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-slate-50 text-left"><tr><th className="px-4 py-3">Username</th><th className="px-4 py-3">Họ tên</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Vai trò</th><th className="px-4 py-3">Trạng thái</th></tr></thead>
        <tbody>{data?.users?.map((u) => (
          <tr key={u.id as string} className="border-t">
            <td className="px-4 py-3">{u.username as string}</td>
            <td className="px-4 py-3">{u.fullName as string}</td>
            <td className="px-4 py-3">{u.email as string}</td>
            <td className="px-4 py-3">{ROLE_LABELS[u.role as string]}</td>
            <td className="px-4 py-3"><StatusBadge status={u.status as string} /></td>
          </tr>
        ))}</tbody>
      </table>
      <Modal open={open} onClose={() => setOpen(false)} title="Tạo tài khoản" wide>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Username" required><input className={inputClass} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} /></FormField>
          <FormField label="Mật khẩu" required><input type="password" className={inputClass} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></FormField>
          <FormField label="Họ tên" required><input className={inputClass} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></FormField>
          <FormField label="Email" required><input className={inputClass} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></FormField>
          <FormField label="Vai trò"><select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="staff">Nhân viên</option><option value="manager">Quản lý</option><option value="admin">Admin</option></select></FormField>
        </div>
        <div className="mt-4 flex justify-end gap-2"><button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button><button type="button" className={btnPrimary} onClick={() => create.mutate()}>Tạo</button></div>
      </Modal>
    </div>
  );
}
