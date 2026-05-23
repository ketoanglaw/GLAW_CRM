const STYLES: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  pending: 'bg-blue-100 text-blue-700',
  sent: 'bg-blue-100 text-blue-700',
  approved: 'bg-green-100 text-green-700',
  paid: 'bg-green-100 text-green-700',
  active: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  overdue: 'bg-red-100 text-red-700',
  expired: 'bg-red-100 text-red-700',
  cancelled: 'bg-slate-100 text-slate-600',
  confirmed: 'bg-green-100 text-green-700',
  inactive: 'bg-slate-100 text-slate-600',
  resigned: 'bg-slate-100 text-slate-600',
  probation: 'bg-amber-100 text-amber-700',
};

const LABELS: Record<string, string> = {
  draft: 'Nháp',
  pending: 'Chờ duyệt',
  sent: 'Đã gửi',
  approved: 'Đã duyệt',
  paid: 'Đã thanh toán',
  active: 'Hoạt động',
  rejected: 'Từ chối',
  overdue: 'Quá hạn',
  expired: 'Hết hạn',
  cancelled: 'Đã huỷ',
  confirmed: 'Đã xác nhận',
  inactive: 'Vô hiệu',
  resigned: 'Nghỉ việc',
  probation: 'Thử việc',
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLES[status] ?? 'bg-slate-100 text-slate-700'}`}>
      {LABELS[status] ?? status}
    </span>
  );
}
