import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Briefcase, CheckSquare, FileWarning, Bell } from 'lucide-react';
import { api } from '../api/client';
import { useAuthStore } from '../store/auth';
import toast from 'react-hot-toast';

interface DashboardSummary {
  openDeals: number;
  dueSoonTasks: number;
  overdueInvoices: number;
  todayReminders: number;
  availability: string;
  lastAttendance?: { type: string; checkedAt: string };
  recentNotifications: Array<{ subject: string; status: string; createdAt: string }>;
}

const cards = [
  { key: 'openDeals' as const, label: 'Deal đang mở', icon: Briefcase, color: 'text-blue-600 bg-blue-50' },
  { key: 'dueSoonTasks' as const, label: 'Task sắp hết hạn', icon: CheckSquare, color: 'text-amber-600 bg-amber-50' },
  { key: 'overdueInvoices' as const, label: 'Công nợ quá hạn', icon: FileWarning, color: 'text-red-600 bg-red-50' },
  { key: 'todayReminders' as const, label: 'Nhắc nhở hôm nay', icon: Bell, color: 'text-green-600 bg-green-50' },
];

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-summary'],
    queryFn: () => api<DashboardSummary>('/dashboard/summary'),
  });

  const checkIn = useMutation({
    mutationFn: (type: 'check_in' | 'check_out') => {
      return new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
      }).then((pos) =>
        api('/hr/attendance/check', {
          method: 'POST',
          body: JSON.stringify({
            type,
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }),
        }),
      ).catch(() =>
        api('/hr/attendance/check', { method: 'POST', body: JSON.stringify({ type }) }),
      );
    },
    onSuccess: (_, type) => {
      qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success(type === 'check_in' ? 'Check-in thành công' : 'Check-out thành công');
    },
    onError: () => toast.error('Chấm công thất bại'),
  });

  const setAvailability = useMutation({
    mutationFn: (status: string) =>
      api('/hr/availability', { method: 'POST', body: JSON.stringify({ status }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
      toast.success('Đã cập nhật trạng thái');
    },
  });

  const availabilityLabels: Record<string, string> = {
    available: 'Sẵn sàng',
    busy: 'Bận',
    offline: 'Offline',
  };

  return (
    <div className="p-8">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Xin chào, {user?.fullName}</h1>
        <p className="text-slate-500">Tổng quan hoạt động hôm nay</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ key, label, icon: Icon, color }) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold">
                  {isLoading ? (
                    <span className="inline-block h-8 w-12 animate-pulse rounded bg-slate-200" />
                  ) : (
                    (data?.[key] ?? 0)
                  )}
                </p>
              </div>
              <div className={`rounded-lg p-2.5 ${color}`}>
                <Icon size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold">Chấm công nhanh</h2>
          {data?.lastAttendance && (
            <p className="mb-3 text-sm text-slate-500">
              Lần cuối: {data.lastAttendance.type === 'check_in' ? 'Check-in' : 'Check-out'} —{' '}
              {new Date(data.lastAttendance.checkedAt).toLocaleString('vi-VN')}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              className="rounded-lg bg-glaw-success px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              disabled={checkIn.isPending}
              onClick={() => checkIn.mutate('check_in')}
            >
              Check-in
            </button>
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-60"
              disabled={checkIn.isPending}
              onClick={() => checkIn.mutate('check_out')}
            >
              Check-out
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold">Trạng thái làm việc</h2>
          <div className="flex gap-2">
            {(['available', 'busy', 'offline'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setAvailability.mutate(s)}
                className={`rounded-full px-4 py-1.5 text-sm ${
                  data?.availability === s
                    ? 'bg-glaw-primary text-white'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {availabilityLabels[s]}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="mb-4 font-semibold">Thông báo gần đây</h2>
          {data?.recentNotifications?.length ? (
            <ul className="divide-y">
              {data.recentNotifications.map((n, i) => (
                <li key={i} className="flex justify-between py-2 text-sm">
                  <span>{n.subject}</span>
                  <span className="text-slate-400">{n.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400">Chưa có thông báo email</p>
          )}
        </section>
      </div>
    </div>
  );
}
