import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency } from '../../utils/format';
import { btnPrimary } from '../../components/forms/FormField';
import { useAuthStore } from '../../store/auth';
import toast from 'react-hot-toast';

interface PayrollRow {
  id: string;
  payPeriod: string;
  approvalStatus: string;
  baseSalary: number;
  grossIncome?: number;
  netPay?: number;
  employee: { fullName: string; employeeCode: string };
}

export default function PayrollPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['payroll'],
    queryFn: () => api<{ items: PayrollRow[] }>('/hr/payroll'),
  });

  const approve = useMutation({
    mutationFn: (id: string) => api(`/hr/payroll/${id}/approve`, { method: 'PATCH' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll'] }); toast.success('Đã duyệt'); },
  });

  const markPaid = useMutation({
    mutationFn: (id: string) => api(`/hr/payroll/${id}/paid`, { method: 'PATCH' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['payroll'] }); toast.success('Đã thanh toán'); },
  });

  return (
    <div className="p-8">
      <PageHeader title="Bảng lương" subtitle="Admin tạo draft, duyệt và đánh dấu đã thanh toán" />
      <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left">
            <tr><th className="px-4 py-3">Nhân viên</th><th className="px-4 py-3">Kỳ</th><th className="px-4 py-3">Gross</th><th className="px-4 py-3">Net</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3"></th></tr>
          </thead>
          <tbody>
            {isLoading ? <tr><td colSpan={6} className="p-8 text-center text-slate-400">Đang tải...</td></tr> :
              data?.items?.map((p) => (
                <tr key={p.id} className="border-t">
                  <td className="px-4 py-3">{p.employee.fullName}</td>
                  <td className="px-4 py-3">{p.payPeriod}</td>
                  <td className="px-4 py-3">{formatCurrency(p.grossIncome ?? 0)}</td>
                  <td className="px-4 py-3 font-medium">{formatCurrency(p.netPay ?? 0)}</td>
                  <td className="px-4 py-3"><StatusBadge status={p.approvalStatus} /></td>
                  <td className="px-4 py-3 space-x-2">
                    {user?.role === 'admin' && p.approvalStatus === 'draft' && (
                      <button type="button" className={btnPrimary} onClick={() => approve.mutate(p.id)}>Duyệt</button>
                    )}
                    {user?.role === 'admin' && p.approvalStatus === 'approved' && (
                      <button type="button" className="text-sm text-green-700" onClick={() => markPaid.mutate(p.id)}>Đã trả</button>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
