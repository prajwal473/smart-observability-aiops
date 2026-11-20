import type { LucideIcon } from 'lucide-react';
import { DashboardPanel } from './DashboardPanel';
import { EmptyState } from './EmptyState';
import { PageHeader } from './PageHeader';

interface ModuleSection {
  title: string;
  description: string;
  icon?: LucideIcon;
}

interface ModulePageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  sections: ModuleSection[];
  footerNote?: string;
}

/** Shared scaffold for module pages so every dashboard starts with the same structure. */
export function ModulePage({ title, description, icon, sections, footerNote }: ModulePageProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard module"
        title={title}
        description={description}
        icon={icon}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        {sections.map((section) => (
          <DashboardPanel
            key={section.title}
            title={section.title}
            description={section.description}
            icon={section.icon}
          >
            <EmptyState
              description="This section is reserved for the upcoming implementation. No metrics are shown yet."
              compact
            />
          </DashboardPanel>
        ))}
      </div>

      {footerNote && <p className="text-xs leading-5 text-slate-500">{footerNote}</p>}
    </div>
  );
}
