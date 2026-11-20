import { Inbox, type LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  description: string;
  title?: string;
  icon?: LucideIcon;
  compact?: boolean;
}

export function EmptyState({
  description,
  title = 'No data connected yet',
  icon: Icon = Inbox,
  compact = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-950/40 text-center ${
        compact ? 'px-4 py-6' : 'px-4 py-10'
      }`}
    >
      <Icon className="h-5 w-5 text-slate-600" aria-hidden="true" />
      <p className="mt-3 text-sm font-medium text-slate-300">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-5 text-slate-500">{description}</p>
    </div>
  );
}
