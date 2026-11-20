import { Activity, Clock, Gauge, LoaderCircle, Network, RefreshCw, Signal } from 'lucide-react';
import { useMemo } from 'react';
import { MetricTimeSeriesChart, type MetricTimeSeriesPoint } from '../components/charts/MetricTimeSeriesChart';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { useNetworkMetrics } from '../hooks';
import type { ConnectivityStatus, TelemetryEnvelope } from '../types';

type NetworkEnvelope = Extract<TelemetryEnvelope, { event_type: 'network_metrics' }>;
type NumericMetricKey = 'bandwidth_mbps' | 'latency_ms' | 'packet_loss_pct';

const CONNECTIVITY_STATUSES: ConnectivityStatus[] = ['up', 'degraded', 'down'];

const connectivityStyles: Record<ConnectivityStatus, string> = {
  up: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  degraded: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  down: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

function networkRecords(envelopes: TelemetryEnvelope[]): NetworkEnvelope[] {
  return envelopes
    .filter((envelope): envelope is NetworkEnvelope => envelope.event_type === 'network_metrics')
    .slice()
    .sort((a, b) => Date.parse(a.event_time_utc) - Date.parse(b.event_time_utc));
}

function seriesFor(records: NetworkEnvelope[], key: NumericMetricKey): MetricTimeSeriesPoint[] {
  return records
    .filter((record) => Number.isFinite(record.data[key]))
    .map((record) => ({ timestamp: record.event_time_utc, value: record.data[key] }));
}

function finiteValue(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function formatNumber(value: number | undefined, unit = ''): string {
  return value === undefined ? '—' : `${value.toFixed(1)}${unit}`;
}

function clockValue(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toISOString().slice(11, 19);
}

function fullTimestamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

function range(values: number[]): { min?: number; max?: number; avg?: number } {
  if (values.length === 0) return {};
  const total = values.reduce((sum, value) => sum + value, 0);
  return { min: Math.min(...values), max: Math.max(...values), avg: total / values.length };
}

function LoadingBlock() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/40 px-4 py-10 text-sm text-slate-400"
    >
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      Loading network telemetry…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load network telemetry</p>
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

export function NetworkPage() {
  const { data, loading, error, refetch } = useNetworkMetrics();

  const records = useMemo(() => networkRecords(data), [data]);
  const latest = records[records.length - 1];
  const latestMetric = latest?.data;

  const bandwidthSeries = useMemo(() => seriesFor(records, 'bandwidth_mbps'), [records]);
  const latencySeries = useMemo(() => seriesFor(records, 'latency_ms'), [records]);
  const packetLossSeries = useMemo(() => seriesFor(records, 'packet_loss_pct'), [records]);

  const bandwidthRange = useMemo(() => range(bandwidthSeries.map((point) => point.value)), [bandwidthSeries]);
  const latencyRange = useMemo(() => range(latencySeries.map((point) => point.value)), [latencySeries]);
  const packetLossRange = useMemo(() => range(packetLossSeries.map((point) => point.value)), [packetLossSeries]);

  const connectivityCounts = useMemo(() => {
    const counts: Record<ConnectivityStatus, number> = { up: 0, degraded: 0, down: 0 };
    for (const record of records) {
      const status = record.data.connectivity_status;
      if (status in counts) counts[status] += 1;
    }
    return counts;
  }, [records]);

  const hasPlottedValues =
    bandwidthSeries.length > 0 || latencySeries.length > 0 || packetLossSeries.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Network"
        title="Network performance"
        description="Bandwidth, latency, packet loss and reported connectivity from network telemetry samples."
        icon={Network}
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error.message} onRetry={refetch} />
      ) : records.length === 0 || !latest || !latestMetric ? (
        <EmptyState
          description="No network telemetry records are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="network-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="network-metrics-heading" className="text-sm font-semibold text-slate-200">
                Latest measurements
              </h2>
              <span className="text-xs text-slate-500">{records.length} records</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <MetricCard
                label="Bandwidth"
                value={finiteValue(latestMetric.bandwidth_mbps)}
                unit="Mbps"
                icon={Gauge}
              />
              <MetricCard
                label="Latency"
                value={finiteValue(latestMetric.latency_ms)}
                unit="ms"
                icon={Activity}
              />
              <MetricCard
                label="Packet loss"
                value={finiteValue(latestMetric.packet_loss_pct)}
                unit="%"
                icon={Signal}
              />
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-xs font-medium text-slate-400">Connectivity status</p>
                  <Network className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium ${
                      connectivityStyles[latestMetric.connectivity_status]
                    }`}
                  >
                    {latestMetric.connectivity_status}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Reported by the collector</p>
              </div>
              <MetricCard
                label="Latest event"
                value={clockValue(latest.event_time_utc)}
                unit="UTC"
                hint={fullTimestamp(latest.event_time_utc)}
                icon={Clock}
              />
            </div>
          </section>

          <section className="space-y-3" aria-labelledby="network-charts-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="network-charts-heading" className="text-sm font-semibold text-slate-200">
                Measurements over time
              </h2>
              <span className="text-xs text-slate-500">Ordered by event_time_utc</span>
            </div>
            <div className="grid gap-4 xl:grid-cols-3">
              <MetricTimeSeriesChart
                title="Bandwidth"
                description="Bandwidth in Mbps per telemetry event."
                icon={Gauge}
                points={bandwidthSeries}
                color="#22d3ee"
                unit=" Mbps"
                domain={[0, 'dataMax']}
              />
              <MetricTimeSeriesChart
                title="Latency"
                description="Latency in milliseconds per telemetry event."
                icon={Activity}
                points={latencySeries}
                color="#a78bfa"
                unit=" ms"
                domain={[0, 'dataMax']}
              />
              <MetricTimeSeriesChart
                title="Packet loss"
                description="Packet loss percentage per telemetry event."
                icon={Signal}
                points={packetLossSeries}
                color="#34d399"
                domain={[0, 'dataMax']}
              />
            </div>
            {!hasPlottedValues && (
              <EmptyState
                description="The available records contain no finite bandwidth, latency or packet loss values to plot."
                compact
              />
            )}
          </section>

          <DashboardPanel
            title="Sample summary"
            description="Figures computed from the available network telemetry records."
            icon={Network}
          >
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                {records.length} samples from {fullTimestamp(records[0].event_time_utc)} to{' '}
                {fullTimestamp(latest.event_time_utc)}
              </p>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[28rem] text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="px-2 py-2 font-medium">Metric</th>
                      <th className="px-2 py-2 font-medium">Minimum</th>
                      <th className="px-2 py-2 font-medium">Maximum</th>
                      <th className="px-2 py-2 font-medium">Average</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    <tr className="border-t border-slate-800">
                      <td className="px-2 py-2">Bandwidth (Mbps)</td>
                      <td className="px-2 py-2">{formatNumber(bandwidthRange.min)}</td>
                      <td className="px-2 py-2">{formatNumber(bandwidthRange.max)}</td>
                      <td className="px-2 py-2">{formatNumber(bandwidthRange.avg)}</td>
                    </tr>
                    <tr className="border-t border-slate-800">
                      <td className="px-2 py-2">Latency (ms)</td>
                      <td className="px-2 py-2">{formatNumber(latencyRange.min)}</td>
                      <td className="px-2 py-2">{formatNumber(latencyRange.max)}</td>
                      <td className="px-2 py-2">{formatNumber(latencyRange.avg)}</td>
                    </tr>
                    <tr className="border-t border-slate-800">
                      <td className="px-2 py-2">Packet loss (%)</td>
                      <td className="px-2 py-2">{formatNumber(packetLossRange.min, '%')}</td>
                      <td className="px-2 py-2">{formatNumber(packetLossRange.max, '%')}</td>
                      <td className="px-2 py-2">{formatNumber(packetLossRange.avg, '%')}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-800 pt-3">
                {CONNECTIVITY_STATUSES.map((status) => (
                  <span
                    key={status}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/40 px-2.5 py-1.5"
                  >
                    <span
                      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${connectivityStyles[status]}`}
                    >
                      {status}
                    </span>
                    <span className="text-xs font-semibold text-slate-200">{connectivityCounts[status]}</span>
                  </span>
                ))}
              </div>
            </div>
          </DashboardPanel>
        </>
      )}
    </div>
  );
}
