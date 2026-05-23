export const DEAL_STAGES: Record<number, string> = {
  0: 'Chưa tiếp nhận',
  1: 'Tiếp nhận',
  2: 'Đang tư vấn',
  3: 'Báo giá',
  4: 'Đàm phán',
  5: 'Chờ ký',
  6: 'Đã ký',
  7: 'Triển khai',
  8: 'Nghiệm thu',
  9: 'Hoàn thành',
};

export const TASK_STAGES: Record<number, string> = {
  0: 'Chờ nhận',
  1: 'Đang làm',
  2: 'Chờ review',
  3: 'Hoàn thành',
  4: 'Huỷ',
};

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Quản trị',
  manager: 'Quản lý',
  staff: 'Nhân viên',
};

export function formatCurrency(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(value);
}
