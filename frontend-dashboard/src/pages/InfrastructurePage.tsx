import { Activity, Gauge, HardDrive, LoaderCircle, MemoryStick, RefreshCw, Server, Clock } from 'lucide-react';
import { useMemo } from 'react';
import { MetricTimeSeriesChart, type MetricTimeSeriesPoint } from '../components/charts/MetricTimeSeriesChart';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { useInfrastructureMetrics } from '../hooks';
import type { TelemetryEnvelope } from '../types';

type InfrastructureEnvelope = Extract<
  TelemetryEnvelope,
  { event_type: 'infrastructure_metrics' }
>;

type MetricKey = 'cpu_pct' | 'memory_pct' | 'disk_pct';

function infrastructureRecords(envelopes: TelemetryEnvelope[]): InfrastructureEnvelope[] {
  return envelopes
    .filter((envelope): envelope is InfrastructureEnvelope => envelope.event_type === 'infrastructure_metrics')
    .slice()
    .sort((a, b) => Date.parse(a.event_time_utc) - Date.parse(b.event_time_utc));
}

function seriesFor(records: InfrastructureEnvelope[], key: MetricKey): MetricTimeSeriesPoint[] {
  return records
    .filter((record) => Number.isFinite(record.data[key]))
    .map((record) => ({ timestamp: record.event_time_utc, value: record.data[key] }));
}

function finiteValue(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function clockValue(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toISOString().slice(11, 19);
}

function fullTimestamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

function LoadingBlock() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/40 px-4 py-10 text-sm text-slate-400"
    >
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      Loading infrastructure telemetry…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load infrastructure telemetry</p>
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

export function InfrastructurePage() {
  const { data, loading, error, refetch } = useInfrastructureMetrics();

  const records = useMemo(() => infrastructureRecords(data), [data]);
  const latest = records[records.length - 1];

  const cpuSeries = useMemo(() => seriesFor(records, 'cpu_pct'), [records]);
  const memorySeries = useMemo(() => seriesFor(records, 'memory_pct'), [records]);
  const diskSeries = useMemo(() => seriesFor(records, 'disk_pct'), [records]);

  const latestMetric = latest?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Infrastructure"
        title="Infrastructure utilization"
        description="CPU, memory and disk telemetry with service availability from the latest infrastructure sample."
        icon={Gauge}
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error.message} onRetry={refetch} />
      ) : records.length === 0 || !latest || !latestMetric ? (
        <EmptyState
          description="No infrastructure telemetry records are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="infrastructure-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="infrastructure-metrics-heading" className="text-sm font-semibold text-slate-200">
                Latest sample
              </h2>
              <span className="text-xs text-slate-500">{records.length} records</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <MetricCard
                label="CPU utilization"
                value={finiteValue(latestMetric.cpu_pct)}
                unit="%"
                icon={Gauge}
              />
              <MetricCard
                label="Memory utilization"
                value={finiteValue(latestMetric.memory_pct)}
                unit="%"
                icon={MemoryStick}
              />
              <MetricCard
                label="Disk utilization"
                value={finiteValue(latestMetric.disk_pct)}
                unit="%"
                icon={HardDrive}
              />
              <MetricCard
                label="Service availability"
                value={latestMetric.service_available ? 'Available' : 'Unavailable'}
                hint="Reported by the collector"
                icon={Activity}
              />
              <MetricCard
                label="Service name"
                value={latestMetric.service_name}
                icon={Server}
              />
              <MetricCard
                label="Latest sample"
                value={clockValue(latest.event_time_utc)}
                unit="UTC"
                hint={fullTimestamp(latest.event_time_utc)}
                icon={Clock}
              />
            </div>
          </section>

          <section className="space-y-3" aria-labelledby="infrastructure-charts-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="infrastructure-charts-heading" className="text-sm font-semibold text-slate-200">
                Utilization over time
              </h2>
              <span className="text-xs text-slate-500">Ordered by event_time_utc</span>
            </div>
            <div className="grid gap-4 xl:grid-cols-3">
              <MetricTimeSeriesChart
                title="CPU utilization"
                description="CPU percentage per telemetry event."
                icon={Gauge}
                points={cpuSeries}
                color="#22d3ee"
              />
              <MetricTimeSeriesChart
                title="Memory utilization"
                description="Memory percentage per telemetry event."
                icon={MemoryStick}
                points={memorySeries}
                color="#a78bfa"
              />
              <MetricTimeSeriesChart
                title="Disk utilization"
                description="Disk percentage per telemetry event."
                icon={HardDrive}
                points={diskSeries}
                color="#34d399"
              />
            </div>
            {cpuSeries.length === 0 && memorySeries.length === 0 && diskSeries.length === 0 && (
              <EmptyState
                description="The available records contain no finite CPU, memory or disk values to plot."
                compact
              />
            )}
          </section>

          <DashboardPanel
            title="About these readings"
            description="Scope and source of the displayed infrastructure data."
            icon={Server}
          >
            <p className="text-xs leading-5 text-slate-400">
              Values are read directly from infrastructure telemetry samples. The displayed summary uses the
              sample with the latest <code className="text-slate-300">event_time_utc</code>; charts plot the
              available samples in timestamp order. No derived health classification or anomaly explanation is
              applied.
            </p>
          </DashboardPanel>
        </>
      )}
    </div>
  );
}
