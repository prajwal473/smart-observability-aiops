import { Boxes, Clock, LoaderCircle, RefreshCw, Server, Settings2 } from 'lucide-react';
import { useMemo } from 'react';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/health/StatusBadge';
import { useCollectorStatuses } from '../hooks';
import type { CollectorStatus, ConfigStatus, HealthStateValue } from '../types';

const HEALTH_STATES: HealthStateValue[] = ['Excellent', 'Good', 'Fair', 'Poor'];
const CONFIG_STATUSES: ConfigStatus[] = ['valid', 'pending_update', 'invalid'];

/** Invalid timestamps must not displace a valid snapshot for the same collector. */
function snapshotTime(iso: string): number {
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : Number.NEGATIVE_INFINITY;
}

/** The fixture is a sequence of status snapshots; keep only the latest per collector. */
function latestPerCollector(records: CollectorStatus[]): CollectorStatus[] {
  const byId = new Map<string, CollectorStatus>();

  for (const record of records) {
    const current = byId.get(record.collector_id);
    if (!current || snapshotTime(record.last_seen_utc) > snapshotTime(current.last_seen_utc)) {
      byId.set(record.collector_id, record);
    }
  }

  return [...byId.values()].sort((a, b) => snapshotTime(b.last_seen_utc) - snapshotTime(a.last_seen_utc));
}

function countsBy<T extends string>(records: CollectorStatus[], getValue: (record: CollectorStatus) => T) {
  const counts = new Map<string, number>();
  for (const record of records) {
    const value = getValue(record) || '—';
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => a.value.localeCompare(b.value));
}

function orderedCounts(
  records: CollectorStatus[],
  getValue: (record: CollectorStatus) => string,
  documented: string[],
) {
  const dynamic = countsBy(records, getValue);
  const rank = (value: string) => {
    const index = documented.indexOf(value);
    return index === -1 ? documented.length : index;
  };
  return dynamic.sort((a, b) => rank(a.value) - rank(b.value) || a.value.localeCompare(b.value));
}

function displayValue(value: string | undefined): string {
  return value && value.trim() ? value : '—';
}

function numericValue(value: number | undefined, unit = ''): string {
  return typeof value === 'number' && Number.isFinite(value) ? `${value}${unit}` : '—';
}

function clockValue(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? displayValue(iso) : date.toISOString().slice(11, 19);
}

function fullTimestamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? displayValue(iso) : date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

function LoadingBlock() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/40 px-4 py-10 text-sm text-slate-400"
    >
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      Loading collector fleet…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load collector fleet</p>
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

export function CollectorFleetPage() {
  const { data, loading, error, refetch } = useCollectorStatuses();

  const collectors = useMemo(() => latestPerCollector(data), [data]);
  const onlineCount = collectors.filter((collector) => collector.online).length;
  const offlineCount = collectors.length - onlineCount;

  const healthCounts = useMemo(
    () => orderedCounts(collectors, (collector) => collector.health_state, HEALTH_STATES),
    [collectors],
  );
  const configCounts = useMemo(
    () => orderedCounts(collectors, (collector) => collector.config_status, CONFIG_STATUSES),
    [collectors],
  );

  const snapshotCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of data) {
      counts.set(record.collector_id, (counts.get(record.collector_id) ?? 0) + 1);
    }
    return counts;
  }, [data]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Collector fleet"
        title="Collector fleet"
        description="Latest reported status for each collector, including health and configuration state."
        icon={Boxes}
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error.message} onRetry={refetch} />
      ) : collectors.length === 0 ? (
        <EmptyState
          description="No collector status snapshots are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="fleet-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="fleet-metrics-heading" className="text-sm font-semibold text-slate-200">
                Fleet summary
              </h2>
              <span className="text-xs text-slate-500">
                Latest snapshot per collector from {data.length} records
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Unique collectors"
                value={collectors.length}
                hint="Deduplicated by collector_id"
                icon={Boxes}
              />
              <MetricCard label="Online" value={onlineCount} icon={Server} />
              <MetricCard label="Offline" value={offlineCount} icon={Server} />
              <MetricCard
                label="Most recent last-seen"
                value={clockValue(collectors[0].last_seen_utc)}
                unit="UTC"
                hint={fullTimestamp(collectors[0].last_seen_utc)}
                icon={Clock}
              />
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <DashboardPanel
              title="Health state distribution"
              description="Health states reported in each collector's latest snapshot."
              icon={Boxes}
            >
              <div className="space-y-2">
                {healthCounts.map(({ value, count }) => (
                  <div
                    key={value}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
                  >
                    {(HEALTH_STATES as string[]).includes(value) ? (
                      <StatusBadge state={value as HealthStateValue} />
                    ) : (
                      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-400">
                        {displayValue(value)}
                      </span>
                    )}
                    <span className="text-xs font-semibold text-slate-200">{count}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                No health reason or stale flag is present on the collector status contract.
              </p>
            </DashboardPanel>

            <DashboardPanel
              title="Configuration status"
              description="Config validity reported in each collector's latest snapshot."
              icon={Settings2}
            >
              <div className="space-y-2">
                {configCounts.map(({ value, count }) => (
                  <div
                    key={value}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
                  >
                    <span className="truncate text-xs font-medium text-slate-300">{displayValue(value)}</span>
                    <span className="text-xs font-semibold text-slate-200">{count}</span>
                  </div>
                ))}
              </div>
            </DashboardPanel>
          </div>

          <DashboardPanel
            title="Collector inventory"
            description="One row per unique collector, using its most recent status snapshot."
            icon={Server}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-2 py-2 font-medium">Collector</th>
                    <th className="px-2 py-2 font-medium">Tenant</th>
                    <th className="px-2 py-2 font-medium">Online</th>
                    <th className="px-2 py-2 font-medium">Health</th>
                    <th className="px-2 py-2 font-medium">Config</th>
                    <th className="px-2 py-2 font-medium">Version</th>
                    <th className="px-2 py-2 font-medium">Collector CPU</th>
                    <th className="px-2 py-2 font-medium">Collector memory</th>
                    <th className="px-2 py-2 font-medium">Last seen (UTC)</th>
                    <th className="px-2 py-2 font-medium">Snapshots</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {collectors.map((collector) => (
                    <tr key={collector.collector_id} className="border-t border-slate-800 align-top">
                      <td className="whitespace-nowrap px-2 py-2 font-medium text-slate-200">
                        {displayValue(collector.collector_id)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-2 text-slate-400">
                        {displayValue(collector.tenant_id)}
                      </td>
                      <td className="px-2 py-2">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                            collector.online
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-slate-700 bg-slate-800 text-slate-400'
                          }`}
                        >
                          {collector.online ? 'online' : 'offline'}
                        </span>
                      </td>
                      <td className="px-2 py-2">
                        {(HEALTH_STATES as string[]).includes(collector.health_state) ? (
                          <StatusBadge state={collector.health_state} />
                        ) : (
                          <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-400">
                            {displayValue(collector.health_state)}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2">{displayValue(collector.config_status)}</td>
                      <td className="whitespace-nowrap px-2 py-2">
                        {displayValue(collector.collector_version)}
                      </td>
                      <td className="px-2 py-2">{numericValue(collector.resource_cpu_pct, '%')}</td>
                      <td className="px-2 py-2">{numericValue(collector.resource_memory_mb, ' MB')}</td>
                      <td className="whitespace-nowrap px-2 py-2 text-slate-400" title={fullTimestamp(collector.last_seen_utc)}>
                        {fullTimestamp(collector.last_seen_utc)}
                      </td>
                      <td className="px-2 py-2">{snapshotCounts.get(collector.collector_id) ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DashboardPanel>
        </>
      )}
    </div>
  );
}
