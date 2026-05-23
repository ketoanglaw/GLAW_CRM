import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../api/client';
import PageHeader from '../../components/ui/PageHeader';
import FormField, { inputClass, btnPrimary } from '../../components/forms/FormField';
import toast from 'react-hot-toast';

export default function EmailSettingsPage() {
  const [form, setForm] = useState({ host: '', port: 587, user: '', pass: '', from: '' });

  const { data } = useQuery({
    queryKey: ['email-settings'],
    queryFn: () => api<{ settings: Record<string, string> }>('/admin/settings/email'),
  });

  useEffect(() => {
    if (data?.settings) setForm((f) => ({ ...f, ...data.settings, port: Number(data.settings.port) || 587 }));
  }, [data]);

  const save = useMutation({
    mutationFn: () => api('/admin/settings/email', { method: 'PUT', body: JSON.stringify(form) }),
    onSuccess: () => toast.success('Đã lưu cấu hình SMTP'),
  });

  return (
    <div className="p-8 max-w-lg">
      <PageHeader title="Cấu hình Email SMTP" />
      <div className="space-y-3 rounded-xl border bg-white p-6">
        <FormField label="SMTP Host"><input className={inputClass} value={form.host} onChange={(e) => setForm({ ...form, host: e.target.value })} /></FormField>
        <FormField label="Port"><input type="number" className={inputClass} value={form.port} onChange={(e) => setForm({ ...form, port: Number(e.target.value) })} /></FormField>
        <FormField label="User"><input className={inputClass} value={form.user} onChange={(e) => setForm({ ...form, user: e.target.value })} /></FormField>
        <FormField label="Password"><input type="password" className={inputClass} value={form.pass} onChange={(e) => setForm({ ...form, pass: e.target.value })} /></FormField>
        <FormField label="From"><input className={inputClass} value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></FormField>
        <button type="button" className={btnPrimary} onClick={() => save.mutate()}>Lưu</button>
      </div>
    </div>
  );
}
