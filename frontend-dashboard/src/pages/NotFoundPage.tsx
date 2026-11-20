import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/common/PageHeader';

export function NotFoundPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="404"
        title="Page not found"
        description="The dashboard page you requested does not exist. Use the sidebar to choose a module, or return to the overview."
        icon={Compass}
      />
      <Link
        className="inline-flex items-center rounded-md bg-cyan-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-cyan-400"
        to="/"
      >
        Return to overview
      </Link>
    </div>
  );
}
