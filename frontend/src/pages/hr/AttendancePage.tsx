import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { formatDate } from '../../utils/format';

export default function AttendancePage() {
  const { data } = useQuery({
    queryKey: ['attendance'],
    queryFn: () => api<{ items: Array<{ id: string; type: string; checkedAt: string; latitude?: number }> }>('/hr/attendance'),
  });

  return (
    <div className="p-8">
      <PageHeader title="Lịch sử chấm công" />
      <div className="rounded-xl border bg-white">
        {data?.items?.map((a) => (
          <div key={a.id} className="flex justify-between border-t px-4 py-3 text-sm first:border-t-0">
            <span className={a.type === 'check_in' ? 'text-green-600' : 'text-orange-600'}>
              {a.type === 'check_in' ? 'Check-in' : 'Check-out'}
            </span>
            <span>{formatDate(a.checkedAt)}</span>
            {a.latitude != null && <span className="text-slate-400">GPS ✓</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
