import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/format';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ['employee', id],
    queryFn: () => api<{ item: Record<string, unknown>; annualLeaveDays: number }>(`/hr/employees/${id}`),
  });

  if (isLoading) return <div className="p-8">Đang tải...</div>;
  const emp = data?.item as Record<string, unknown>;
  if (!emp) return <div className="p-8">Không tìm thấy</div>;

  const contracts = (emp.contracts as Record<string, unknown>[]) ?? [];
  const payrolls = (emp.payrolls as Record<string, unknown>[]) ?? [];
  const leaves = (emp.leaveRequests as Record<string, unknown>[]) ?? [];

  return (
    <div className="p-8">
      <PageHeader title={emp.fullName as string} subtitle={`Mã: ${emp.employeeCode}`} />
      <div className="mb-4"><StatusBadge status={emp.status as string} /></div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-white p-6">
          <h2 className="mb-4 font-semibold">Thông tin</h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-slate-500">Phòng ban</dt><dd>{String(emp.department ?? '—')}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Chức vụ</dt><dd>{String(emp.position ?? '—')}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Ngày phép/năm</dt><dd>{data?.annualLeaveDays ?? 0} ngày</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Điện thoại</dt><dd>{String(emp.phone ?? '—')}</dd></div>
          </dl>
        </section>

        <section className="rounded-xl border bg-white p-6">
          <h2 className="mb-4 font-semibold">Hợp đồng ({contracts.length})</h2>
          {contracts.map((c) => (
            <div key={c.id as string} className="mb-2 rounded border p-3 text-sm">
              <p className="font-medium">{c.contractNumber as string}</p>
              <p className="text-slate-500">{c.contractType as string} · <StatusBadge status={c.status as string} /></p>
            </div>
          ))}
        </section>

        <section className="rounded-xl border bg-white p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Bảng lương gần đây</h2>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-slate-500"><th className="pb-2">Kỳ</th><th>Trạng thái</th><th>Lương cơ bản</th></tr></thead>
            <tbody>
              {payrolls.map((p) => (
                <tr key={p.id as string} className="border-t">
                  <td className="py-2">{p.payPeriod as string}</td>
                  <td><StatusBadge status={p.approvalStatus as string} /></td>
                  <td>{formatCurrency(Number(p.baseSalary ?? 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-xl border bg-white p-6 lg:col-span-2">
          <h2 className="mb-4 font-semibold">Nghỉ phép</h2>
          {leaves.map((l) => (
            <div key={l.id as string} className="flex justify-between border-t py-2 text-sm">
              <span>{formatDate(l.leaveFrom as string)} → {formatDate(l.leaveTo as string)}</span>
              <StatusBadge status={l.status as string} />
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
