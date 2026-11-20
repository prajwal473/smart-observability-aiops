import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  /** Presentation only: callers supply the value. Omitted values render as a dash. */
  value?: string | number;
  unit?: string;
  hint?: string;
  icon?: LucideIcon;
}

export function MetricCard({ label, value, unit, hint, icon: Icon }: MetricCardProps) {
  const hasValue = value !== undefined && value !== null && value !== '';

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-xs font-medium text-slate-400">{label}</p>
        {Icon && <Icon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />}
      </div>
      <p className={`mt-3 text-2xl font-semibold tracking-tight ${hasValue ? 'text-slate-50' : 'text-slate-600'}`}>
        {hasValue ? value : '—'}
        {hasValue && unit && <span className="ml-1 text-sm font-normal text-slate-400">{unit}</span>}
      </p>
      {hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}
