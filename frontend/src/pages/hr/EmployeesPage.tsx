import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import Modal from '../../components/ui/Modal';
import FormField, { inputClass, btnPrimary, btnSecondary } from '../../components/forms/FormField';
import toast from 'react-hot-toast';

interface Employee {
  id: string;
  employeeCode: string;
  fullName: string;
  department?: string;
  position?: string;
  status: string;
  contractExpiringSoon?: boolean;
}

export default function EmployeesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ employeeCode: '', fullName: '', department: '', position: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['employees', search],
    queryFn: () => api<{ items: Employee[] }>(`/hr/employees?search=${encodeURIComponent(search)}`),
  });

  const create = useMutation({
    mutationFn: () => api('/hr/employees', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast.success('Đã thêm nhân viên');
      setOpen(false);
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : 'Lỗi'),
  });

  return (
    <div className="p-8">
      <PageHeader
        title="Danh sách nhân viên"
        action={
          <button type="button" className={btnPrimary} onClick={() => setOpen(true)}>+ Thêm nhân viên</button>
        }
      />
      <input
        className={`${inputClass} mb-4 max-w-sm`}
        placeholder="Tìm kiếm..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-600">
            <tr>
              <th className="px-4 py-3">Mã NV</th>
              <th className="px-4 py-3">Họ tên</th>
              <th className="px-4 py-3">Phòng ban</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Đang tải...</td></tr>
            ) : (
              data?.items?.map((e) => (
                <tr key={e.id} className="border-t hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs">{e.employeeCode}</td>
                  <td className="px-4 py-3">
                    {e.fullName}
                    {e.contractExpiringSoon && (
                      <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-xs text-red-700">HĐ sắp hết hạn</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{e.department ?? '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={e.status} /></td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/hr/employees/${e.id}`} className="text-glaw-accent hover:underline">Chi tiết</Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Thêm nhân viên">
        <div className="space-y-3">
          <FormField label="Mã nhân viên" required>
            <input className={inputClass} value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} />
          </FormField>
          <FormField label="Họ tên" required>
            <input className={inputClass} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          </FormField>
          <FormField label="Phòng ban">
            <input className={inputClass} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </FormField>
          <FormField label="Chức vụ">
            <input className={inputClass} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className={btnSecondary} onClick={() => setOpen(false)}>Huỷ</button>
            <button type="button" className={btnPrimary} onClick={() => create.mutate()} disabled={create.isPending}>Lưu</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
