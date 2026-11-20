import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface DashboardPanelProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DashboardPanel({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className = '',
}: DashboardPanelProps) {
  return (
    <section
      className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900/50 ${className}`}
    >
      <div className="flex items-start gap-3 border-b border-slate-800 px-5 py-4">
        {Icon && (
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-800 text-slate-400">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
          {description && <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>}
        </div>
        {actions && <div className="shrink-0">{actions}</div>}
      </div>
      <div className="flex-1 p-5">{children}</div>
    </section>
  );
}
