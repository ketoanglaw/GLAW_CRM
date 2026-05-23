export function formatCurrency(value: number) {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(value);
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('vi-VN').format(new Date(date));
}
