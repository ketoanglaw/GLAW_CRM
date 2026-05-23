import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import { inputClass, btnPrimary } from '../../components/forms/FormField';
import { useAuthStore } from '../../store/auth';
import toast from 'react-hot-toast';

type Tab = 'sources' | 'categories' | 'services';

export default function CatalogPage() {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState<Tab>('sources');
  const [name, setName] = useState('');
  const qc = useQueryClient();

  const { data: sources } = useQuery({ queryKey: ['sources'], queryFn: () => api<{ items: Array<{ id: string; name: string }> }>('/catalog/sources') });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => api<{ items: Array<{ id: string; name: string; services?: unknown[] }> }>('/catalog/service-categories') });
  const { data: services } = useQuery({ queryKey: ['services'], queryFn: () => api<{ items: Array<{ id: string; name: string; category: { name: string } }> }>('/catalog/services') });

  const create = useMutation({
    mutationFn: () => {
      if (tab === 'sources') return api('/catalog/sources', { method: 'POST', body: JSON.stringify({ name }) });
      if (tab === 'categories') return api('/catalog/service-categories', { method: 'POST', body: JSON.stringify({ name }) });
      const catId = categories?.items?.[0]?.id;
      return api('/catalog/services', { method: 'POST', body: JSON.stringify({ name, categoryId: catId }) });
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success('Đã thêm');
      setName('');
    },
  });

  if (user?.role !== 'admin') {
    return <div className="p-8 text-center text-slate-500">Chỉ Admin truy cập danh mục</div>;
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'sources', label: 'Nguồn' },
    { id: 'categories', label: 'Danh mục dịch vụ' },
    { id: 'services', label: 'Dịch vụ' },
  ];

  const items = tab === 'sources' ? sources?.items : tab === 'categories' ? categories?.items : services?.items;

  return (
    <div className="p-8">
      <PageHeader title="Danh mục" subtitle="Quản lý nguồn, danh mục và dịch vụ" />
      <div className="mb-4 flex gap-2">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`rounded-lg px-4 py-2 text-sm ${tab === t.id ? 'bg-glaw-primary text-white' : 'border'}`}>{t.label}</button>
        ))}
      </div>
      <div className="mb-4 flex gap-2">
        <input className={`${inputClass} max-w-xs`} placeholder="Tên mới..." value={name} onChange={(e) => setName(e.target.value)} />
        <button type="button" className={btnPrimary} onClick={() => create.mutate()} disabled={!name}>Thêm</button>
      </div>
      <ul className="rounded-xl border bg-white divide-y">
        {items?.map((item) => (
          <li key={item.id} className="px-4 py-3 text-sm">
            {item.name}
            {'category' in item && (item as { category?: { name: string } }).category ? (
              <span className="ml-2 text-slate-400">({(item as { category: { name: string } }).category.name})</span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
