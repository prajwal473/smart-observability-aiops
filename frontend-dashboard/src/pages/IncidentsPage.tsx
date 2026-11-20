import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  LoaderCircle,
  RefreshCw,
  Server,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { useIncidents } from '../hooks';
import type { Incident, IncidentStatus, Severity } from '../types';

const STATUSES: IncidentStatus[] = ['open', 'acknowledged', 'resolved'];
const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];
type StatusFilter = IncidentStatus | 'all';

const severityStyles: Record<Severity, string> = {
  low: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  high: 'border-orange-500/30 bg-orange-500/10 text-orange-300',
  critical: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

const statusStyles: Record<IncidentStatus, string> = {
  open: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  acknowledged: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  resolved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
};

function displayValue(value: string | undefined): string {
  return value && value.trim() ? value : '—';
}

function timestamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? displayValue(iso) : date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

function timeValue(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

function idList(ids: string[] | undefined): string {
  return Array.isArray(ids) && ids.length > 0 ? ids.filter(Boolean).join(', ') || '—' : '—';
}

function Pill({ value, styles }: { value: string; styles?: Record<string, string> }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        styles && value in styles
          ? styles[value]
          : 'border-slate-700 bg-slate-800 text-slate-400'
      }`}
    >
      {displayValue(value)}
    </span>
  );
}

function LoadingBlock() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/40 px-4 py-10 text-sm text-slate-400"
    >
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      Loading incidents…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load incidents</p>
      <p className="mt-1 break-words text-xs text-rose-200/80">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-rose-400/40 px-2.5 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/20"
      >
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}

export function IncidentsPage() {
  const { data, loading, error, refetch } = useIncidents();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const incidents = useMemo(
    () => data.slice().sort((a, b) => timeValue(b.updated_at_utc) - timeValue(a.updated_at_utc)),
    [data],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<IncidentStatus, number> = { open: 0, acknowledged: 0, resolved: 0 };
    for (const incident of incidents) {
      if (incident.status in counts) counts[incident.status] += 1;
    }
    return counts;
  }, [incidents]);

  const severityCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const incident of incidents) {
      const severity = incident.severity || '—';
      counts.set(severity, (counts.get(severity) ?? 0) + 1);
    }
    const rank = (value: string) => {
      const index = SEVERITIES.indexOf(value as Severity);
      return index === -1 ? SEVERITIES.length : index;
    };
    return [...counts.entries()]
      .map(([value, count]) => ({ value, count }))
      .sort((a, b) => rank(a.value) - rank(b.value));
  }, [incidents]);

  const visibleIncidents = useMemo(
    () => (statusFilter === 'all' ? incidents : incidents.filter((incident) => incident.status === statusFilter)),
    [incidents, statusFilter],
  );

  const filterOptions: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: incidents.length },
    ...STATUSES.map((status) => ({ value: status as StatusFilter, label: status, count: statusCounts[status] })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AIOps incidents"
        title="Incidents"
        description="Correlated incidents with documented severity, status, affected sources and linked identifiers."
        icon={AlertTriangle}
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error.message} onRetry={refetch} />
      ) : incidents.length === 0 ? (
        <EmptyState
          description="No incident records are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="incident-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="incident-metrics-heading" className="text-sm font-semibold text-slate-200">
                Incident summary
              </h2>
              <span className="text-xs text-slate-500">Counts across all loaded incidents</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Total incidents" value={incidents.length} icon={AlertTriangle} />
              {STATUSES.map((status) => (
                <MetricCard
                  key={status}
                  label={status.charAt(0).toUpperCase() + status.slice(1)}
                  value={statusCounts[status]}
                  icon={Clock}
                />
              ))}
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <DashboardPanel
              title="Severity distribution"
              description="Incidents grouped by the documented severity values."
              icon={AlertTriangle}
            >
              <div className="space-y-2">
                {severityCounts.map(({ value, count }) => (
                  <div
                    key={value}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
                  >
                    <Pill value={value} styles={severityStyles} />
                    <span className="text-xs font-semibold text-slate-200">{count}</span>
                  </div>
                ))}
              </div>
            </DashboardPanel>

            <DashboardPanel
              title="Status breakdown"
              description="Counts by the documented incident status values."
              icon={Clock}
            >
              <div className="space-y-2">
                {STATUSES.map((status) => (
                  <div
                    key={status}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
                  >
                    <Pill value={status} styles={statusStyles} />
                    <span className="text-xs font-semibold text-slate-200">{statusCounts[status]}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Severity reuses the documented security severity enum; no priority field is defined.
              </p>
            </DashboardPanel>
          </div>

          <DashboardPanel
            title="Incident list"
            description="Newest updates first. Select a row to view all recorded identifiers and timestamps."
            icon={Server}
            actions={
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter incidents by status">
                {filterOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={statusFilter === option.value}
                    onClick={() => setStatusFilter(option.value)}
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      statusFilter === option.value
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {option.label} ({option.count})
                  </button>
                ))}
              </div>
            }
          >
            {visibleIncidents.length === 0 ? (
              <EmptyState description="No incidents match the selected status." compact />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[54rem] text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="px-2 py-2 font-medium">Incident</th>
                      <th className="px-2 py-2 font-medium">Title</th>
                      <th className="px-2 py-2 font-medium">Severity</th>
                      <th className="px-2 py-2 font-medium">Status</th>
                      <th className="px-2 py-2 font-medium">Opened (UTC)</th>
                      <th className="px-2 py-2 font-medium">Affected sources</th>
                      <th className="px-2 py-2 font-medium">Details</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    {visibleIncidents.map((incident: Incident) => {
                      const expanded = expandedId === incident.incident_id;
                      return (
                        <FragmentRow
                          key={incident.incident_id}
                          incident={incident}
                          expanded={expanded}
                          onToggle={() => setExpandedId(expanded ? null : incident.incident_id)}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </DashboardPanel>
        </>
      )}
    </div>
  );
}

interface FragmentRowProps {
  incident: Incident;
  expanded: boolean;
  onToggle: () => void;
}

function FragmentRow({ incident, expanded, onToggle }: FragmentRowProps) {
  return (
    <>
      <tr className="border-t border-slate-800 align-top">
        <td className="whitespace-nowrap px-2 py-2 font-medium text-slate-200">
          {displayValue(incident.incident_id)}
        </td>
        <td className="max-w-xs px-2 py-2">{displayValue(incident.title)}</td>
        <td className="px-2 py-2">
          <Pill value={incident.severity} styles={severityStyles} />
        </td>
        <td className="px-2 py-2">
          <Pill value={incident.status} styles={statusStyles} />
        </td>
        <td className="whitespace-nowrap px-2 py-2 text-slate-400">{timestamp(incident.opened_at_utc)}</td>
        <td className="px-2 py-2">{idList(incident.affected_source_ids)}</td>
        <td className="px-2 py-2">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
          >
            {expanded ? 'Hide' : 'Details'}
            {expanded ? (
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        </td>
      </tr>
      {expanded && (
        <tr className="border-t border-slate-800 bg-slate-950/40">
          <td colSpan={7} className="px-4 py-3">
            <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <Detail label="Incident ID" value={displayValue(incident.incident_id)} />
              <Detail label="Tenant" value={displayValue(incident.tenant_id)} />
              <Detail label="Title" value={displayValue(incident.title)} />
              <Detail label="Severity" value={displayValue(incident.severity)} />
              <Detail label="Status" value={displayValue(incident.status)} />
              <Detail label="Opened (UTC)" value={timestamp(incident.opened_at_utc)} />
              <Detail label="Updated (UTC)" value={timestamp(incident.updated_at_utc)} />
              <Detail label="Affected sources" value={idList(incident.affected_source_ids)} />
              <Detail label="Contributing anomaly IDs" value={idList(incident.contributing_anomaly_ids)} />
              <Detail label="Recommendation ID" value={displayValue(incident.recommendation_id)} />
            </dl>
          </td>
        </tr>
      )}
    </>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{label}</dt>
      <dd className="mt-1 break-words text-xs text-slate-300">{value}</dd>
    </div>
  );
}
