interface Props {
  label: string;
  children: React.ReactNode;
  required?: boolean;
}

export default function FormField({ label, children, required }: Props) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-slate-700">
        {label}{required && <span className="text-red-500"> *</span>}
      </label>
      {children}
    </div>
  );
}

export const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-glaw-accent focus:outline-none focus:ring-2 focus:ring-blue-100';

export const btnPrimary = 'rounded-lg bg-glaw-primary px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60';
export const btnSecondary = 'rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50';
