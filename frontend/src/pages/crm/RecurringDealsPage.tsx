import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';

export default function RecurringDealsPage() {
  const { data } = useQuery({
    queryKey: ['recurring-deals'],
    queryFn: () => api<{ items: Array<Record<string, unknown>> }>('/crm/recurring-deals'),
  });

  return (
    <div className="p-8">
      <PageHeader title="Cơ hội lặp lại" subtitle="Recurring deals và chu kỳ" />
      <div className="space-y-3">
        {data?.items?.map((d) => (
          <div key={d.id as string} className="rounded-xl border bg-white p-4">
            <p className="font-medium">{d.name as string}</p>
            <p className="text-sm text-slate-500">{d.recurrenceType as string}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
