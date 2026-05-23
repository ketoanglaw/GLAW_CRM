import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { formatDate } from '../../utils/format';

export default function AuditLogPage() {
  const { data } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/admin/audit-logs'),
  });

  return (
    <div className="p-8">
      <PageHeader title="Audit Log" subtitle="Lịch sử thay đổi hệ thống" />
      <table className="w-full rounded-xl border bg-white text-sm">
        <thead className="bg-slate-50 text-left">
          <tr><th className="px-4 py-3">Thời gian</th><th className="px-4 py-3">Bảng</th><th className="px-4 py-3">Hành động</th><th className="px-4 py-3">Người thực hiện</th></tr>
        </thead>
        <tbody>{data?.items?.map((l) => {
          const by = l.changedBy as { fullName?: string } | null;
          return (
            <tr key={l.id as string} className="border-t">
              <td className="px-4 py-3">{formatDate(l.changedAt as string)}</td>
              <td className="px-4 py-3 font-mono text-xs">{l.tableName as string}</td>
              <td className="px-4 py-3">{l.action as string}</td>
              <td className="px-4 py-3">{by?.fullName ?? '—'}</td>
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}
