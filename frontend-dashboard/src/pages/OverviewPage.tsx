import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Boxes,
  Gauge,
  LayoutDashboard,
  LoaderCircle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { primaryNavigation } from '../app/navigation';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/health/StatusBadge';
import {
  useCollectorStatuses,
  useEgressAudit,
  useIncidents,
  useInfrastructureMetrics,
  useSecurityEvents,
  type DashboardResource,
} from '../hooks';
import type { CollectorStatus, ConfigStatus, HealthStateValue, TelemetryEnvelope } from '../types';

const HEALTH_STATES: HealthStateValue[] = ['Excellent', 'Good', 'Fair', 'Poor'];
const CONFIG_STATUSES: ConfigStatus[] = ['valid', 'pending_update', 'invalid'];

type InfrastructureEnvelope = Extract<
  TelemetryEnvelope,
  { event_type: 'infrastructure_metrics' }
>;

function latestByCollector(records: CollectorStatus[]): CollectorStatus[] {
  const byId = new Map<string, CollectorStatus>();

  for (const record of records) {
    const current = byId.get(record.collector_id);
    if (!current || Date.parse(record.last_seen_utc) > Date.parse(current.last_seen_utc)) {
      byId.set(record.collector_id, record);
    }
  }

  return [...byId.values()];
}

function latestByTime<T extends { event_time_utc: string }>(records: T[]): T | undefined {
  return records.reduce<T | undefined>((latest, record) => {
    if (!latest || Date.parse(record.event_time_utc) > Date.parse(latest.event_time_utc)) {
      return record;
    }
    return latest;
  }, undefined);
}

/** Counts only seeded keys; unexpected enum values are ignored instead of producing NaN entries. */
function countKnownValue<K extends string>(counts: Record<K, number>, value: string): void {
  if (Object.prototype.hasOwnProperty.call(counts, value)) {
    counts[value as K] += 1;
  }
}

function LoadingBlock() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/40 px-4 py-8 text-sm text-slate-400"
    >
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      Loading data…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load data</p>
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

interface DataStateProps<T> {
  resource: DashboardResource<T>;
  emptyDescription: string;
  children: (data: T[]) => ReactNode;
}

function DataState<T>({ resource, emptyDescription, children }: DataStateProps<T>) {
  if (resource.loading) return <LoadingBlock />;
  if (resource.error) {
    return <ErrorBlock message={resource.error.message} onRetry={resource.refetch} />;
  }
  if (resource.data.length === 0) {
    return <EmptyState description={emptyDescription} compact />;
  }
  return <>{children(resource.data)}</>;
}

export function OverviewPage() {
  const collectorResource = useCollectorStatuses();
  const incidentResource = useIncidents();
  const securityResource = useSecurityEvents();
  const infrastructureResource = useInfrastructureMetrics();
  const egressResource = useEgressAudit();

  const resources = [
    collectorResource,
    incidentResource,
    securityResource,
    infrastructureResource,
  ];
  const loading = resources.some((resource) => resource.loading);
  const loadError = resources.find((resource) => resource.error)?.error ?? null;
  const retryAll = () => resources.forEach((resource) => resource.refetch());

  const latestCollectors = latestByCollector(collectorResource.data);
  const onlineCollectors = latestCollectors.filter((collector) => collector.online).length;
  const openIncidents = incidentResource.data.filter((incident) => incident.status === 'open').length;
  const securityEventTotal = securityResource.data.reduce(
    (total, record) =>
      total + (record.event_type === 'security_events' ? record.data.count : 0),
    0,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Platform overview"
        title="Observability command center"
        description="Unified view across telemetry, collector health and AIOps. Figures below are derived from the active data source."
        icon={LayoutDashboard}
      />

      <section className="space-y-3" aria-labelledby="key-metrics-heading">
        <div className="flex items-center justify-between gap-4">
          <h2 id="key-metrics-heading" className="text-sm font-semibold text-slate-200">
            Key metrics
          </h2>
          <span className="text-xs text-slate-500">From active data source</span>
        </div>
        {loading ? (
          <LoadingBlock />
        ) : loadError ? (
          <ErrorBlock message={loadError.message} onRetry={retryAll} />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Collectors"
              value={latestCollectors.length}
              hint={`${onlineCollectors} online`}
              icon={Boxes}
            />
            <MetricCard
              label="Incidents"
              value={incidentResource.data.length}
              hint={`${openIncidents} open`}
              icon={AlertTriangle}
            />
            <MetricCard
              label="Security events"
              value={securityEventTotal}
              hint={`${securityResource.data.length} event summaries`}
              icon={ShieldAlert}
            />
            <MetricCard
              label="Infrastructure samples"
              value={infrastructureResource.data.length}
              hint="Telemetry records"
              icon={Gauge}
            />
          </div>
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        <DashboardPanel
          title="Collector health summary"
          description="Health states from the latest status snapshot per collector."
          icon={Activity}
        >
          <DataState
            resource={collectorResource}
            emptyDescription="No collector status snapshots are available."
          >
            {(records) => {
              const latest = latestByCollector(records);
              const healthCounts = { Excellent: 0, Good: 0, Fair: 0, Poor: 0 };
              const configCounts = { valid: 0, pending_update: 0, invalid: 0 };

              for (const collector of latest) {
                countKnownValue(healthCounts, collector.health_state);
                countKnownValue(configCounts, collector.config_status);
              }

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {HEALTH_STATES.map((state) => (
                      <span
                        key={state}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/40 px-2.5 py-1.5"
                      >
                        <StatusBadge state={state} />
                        <span className="text-xs font-semibold text-slate-200">
                          {healthCounts[state]}
                        </span>
                      </span>
                    ))}
                  </div>

                  <p className="text-xs text-slate-400">
                    {latest.filter((collector) => collector.online).length} of {latest.length}{' '}
                    collectors online
                  </p>

                  <div className="border-t border-slate-800 pt-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Configuration status
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {CONFIG_STATUSES.map((status) => (
                        <span key={status} className="text-xs text-slate-400">
                          {status}: <span className="font-semibold text-slate-200">{configCounts[status]}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }}
          </DataState>
        </DashboardPanel>

        <DashboardPanel
          title="Infrastructure snapshot"
          description="Values from the most recent infrastructure telemetry record."
          icon={Gauge}
        >
          <DataState
            resource={infrastructureResource}
            emptyDescription="No infrastructure telemetry records are available."
          >
            {(records) => {
              const infrastructureRecords = records.filter(
                (record): record is InfrastructureEnvelope =>
                  record.event_type === 'infrastructure_metrics',
              );
              const latest = latestByTime(infrastructureRecords);

              if (!latest) {
                return (
                  <EmptyState
                    description="The response contains no infrastructure metrics."
                    compact
                  />
                );
              }

              const { cpu_pct, memory_pct, disk_pct, service_available, service_name } =
                latest.data;

              return (
                <div className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <MetricCard label="CPU" value={cpu_pct} unit="%" hint={`Service: ${service_name}`} />
                    <MetricCard label="Memory" value={memory_pct} unit="%" />
                    <MetricCard label="Disk" value={disk_pct} unit="%" />
                    <MetricCard
                      label="Service available"
                      value={service_available ? 'Yes' : 'No'}
                      hint="From latest sample"
                    />
                  </div>
                  <p className="text-xs text-slate-500">
                    Latest sample: {latest.event_time_utc} · {infrastructureRecords.length} records
                  </p>
                </div>
              );
            }}
          </DataState>
        </DashboardPanel>
      </div>

      <DashboardPanel
        title="Egress Proof Panel"
        description="Evidence of metadata sent and fields redacted at the collector."
        icon={ShieldCheck}
        actions={
          <Link
            to="/egress"
            className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
          >
            Open panel
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        }
      >
        <DataState
          resource={egressResource}
          emptyDescription="No egress audit records are available."
        >
          {(records) => {
            const uniquePayloads = new Set(
              records.map((record) => record.payload_id).filter(Boolean),
            ).size;

            return (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500">
                    Audit records
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-100">{records.length}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500">
                    Unique payloads
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-100">{uniquePayloads}</p>
                </div>
              </div>
            );
          }}
        </DataState>
      </DashboardPanel>

      <DashboardPanel
        title="Dashboard modules"
        description="All modules share this application shell and data-access layer."
        icon={LayoutDashboard}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {primaryNavigation
            .filter((item) => item.path !== '/')
            .map(({ path, label, description, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className="group rounded-lg border border-slate-800 bg-slate-950/40 p-4 hover:border-cyan-500/30 hover:bg-slate-800/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="h-4 w-4 text-slate-500 group-hover:text-cyan-400" aria-hidden="true" />
                  <ArrowRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-cyan-400" aria-hidden="true" />
                </div>
                <p className="mt-3 text-sm font-medium text-slate-200">{label}</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
              </Link>
            ))}
        </div>
      </DashboardPanel>
    </div>
  );
}
