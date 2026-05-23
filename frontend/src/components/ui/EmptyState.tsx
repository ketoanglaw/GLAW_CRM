export default function EmptyState({ message = 'Chưa có dữ liệu' }: { message?: string }) {
  return <p className="py-12 text-center text-slate-400">{message}</p>;
}
