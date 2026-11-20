import { Clock, Layers, LoaderCircle, RefreshCw, Server, ShieldAlert, Tag } from 'lucide-react';
import { useMemo } from 'react';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { useSecurityEvents } from '../hooks';
import type { Severity, TelemetryEnvelope } from '../types';

type SecurityEnvelope = Extract<TelemetryEnvelope, { event_type: 'security_events' }>;

/** §4 defines this severity set; events outside it are still displayed as raw values. */
const SEVERITIES: Severity[] = ['low', 'medium', 'high', 'critical'];

const severityStyles: Record<Severity, string> = {
  low: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
  medium: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  high: 'border-orange-500/30 bg-orange-500/10 text-orange-300',
  critical: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
};

const severityColors: Record<Severity, string> = {
  low: '#22d3ee',
  medium: '#fbbf24',
  high: '#fb923c',
  critical: '#fb7185',
};

interface DistributionRow {
  label: string;
  summaries: number;
  events: number;
  color?: string;
}

function securityRecords(envelopes: TelemetryEnvelope[]): SecurityEnvelope[] {
  return envelopes
    .filter((envelope): envelope is SecurityEnvelope => envelope.event_type === 'security_events')
    .slice()
    .sort((a, b) => Date.parse(a.event_time_utc) - Date.parse(b.event_time_utc));
}

function finiteCount(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

function clockValue(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toISOString().slice(11, 19);
}

function fullTimestamp(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

function distribution(
  records: SecurityEnvelope[],
  getLabel: (record: SecurityEnvelope) => string,
  order: (label: string) => number,
  colorFor?: (label: string) => string | undefined,
): DistributionRow[] {
  const byLabel = new Map<string, DistributionRow>();

  for (const record of records) {
    const label = getLabel(record) || '—';
    const row = byLabel.get(label) ?? { label, summaries: 0, events: 0 };
    row.summaries += 1;
    row.events += finiteCount(record.data.count);
    byLabel.set(label, row);
  }

  return [...byLabel.values()]
    .map((row) => ({ ...row, color: colorFor?.(row.label) }))
    .sort((a, b) => order(a.label) - order(b.label) || a.label.localeCompare(b.label));
}

function DistributionList({ rows }: { rows: DistributionRow[] }) {
  const max = rows.reduce((highest, row) => Math.max(highest, row.events), 0);

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.label}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <span className="truncate font-medium text-slate-300">{row.label}</span>
            <span className="shrink-0 text-slate-500">
              {row.events} events · {row.summaries} summaries
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full"
              style={{
                width: max > 0 ? `${(row.events / max) * 100}%` : '0%',
                backgroundColor: row.color ?? '#22d3ee',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const known = (SEVERITIES as string[]).includes(severity);
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        known ? severityStyles[severity as Severity] : 'border-slate-700 bg-slate-800 text-slate-400'
      }`}
    >
      {severity}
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
      Loading security events…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load security events</p>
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

export function SecurityPage() {
  const { data, loading, error, refetch } = useSecurityEvents();

  const records = useMemo(() => securityRecords(data), [data]);
  const latest = records[records.length - 1];

  const totalEvents = useMemo(
    () => records.reduce((total, record) => total + finiteCount(record.data.count), 0),
    [records],
  );

  const severityRows = useMemo(
    () =>
      distribution(
        records,
        (record) => record.data.severity,
        (label) => {
          const index = (SEVERITIES as string[]).indexOf(label);
          return index === -1 ? SEVERITIES.length : index;
        },
        (label) => severityColors[label as Severity],
      ),
    [records],
  );

  const categoryRows = useMemo(
    () => distribution(records, (record) => record.data.event_category, () => 0),
    [records],
  );

  const sources = useMemo(
    () => [...new Set(records.map((record) => record.source_id).filter(Boolean))],
    [records],
  );
  const collectors = useMemo(
    () => [...new Set(records.map((record) => record.collector_id).filter(Boolean))],
    [records],
  );
  const timezones = useMemo(
    () => [...new Set(records.map((record) => record.source_timezone).filter(Boolean))],
    [records],
  );

  const newestFirst = useMemo(() => records.slice().reverse(), [records]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Security"
        title="Security events"
        description="Summarized security events with pseudonymous sources and no raw payloads."
        icon={ShieldAlert}
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error.message} onRetry={refetch} />
      ) : records.length === 0 || !latest ? (
        <EmptyState
          description="No security event records are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="security-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="security-metrics-heading" className="text-sm font-semibold text-slate-200">
                Event summary
              </h2>
              <span className="text-xs text-slate-500">From recorded event counts</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Total events"
                value={totalEvents}
                hint={`${records.length} summary records`}
                icon={ShieldAlert}
              />
              <MetricCard label="Categories" value={categoryRows.length} icon={Tag} />
              <MetricCard label="Severities observed" value={severityRows.length} icon={Layers} />
              <MetricCard
                label="Latest event"
                value={clockValue(latest.event_time_utc)}
                unit="UTC"
                hint={fullTimestamp(latest.event_time_utc)}
                icon={Clock}
              />
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-3">
            <DashboardPanel
              title="Severity distribution"
              description="Summary records and event counts by reported severity."
              icon={ShieldAlert}
            >
              <DistributionList rows={severityRows} />
            </DashboardPanel>

            <DashboardPanel
              title="Category distribution"
              description="Summary records and event counts by event category."
              icon={Tag}
            >
              <DistributionList rows={categoryRows} />
            </DashboardPanel>

            <DashboardPanel
              title="Source scope"
              description="Identifiers attached to the available records."
              icon={Server}
            >
              <div className="space-y-3 text-xs">
                <div>
                  <p className="mb-1 font-medium text-slate-400">Sources ({sources.length})</p>
                  <p className="break-words text-slate-300">{sources.join(', ') || '—'}</p>
                </div>
                <div className="border-t border-slate-800 pt-3">
                  <p className="mb-1 font-medium text-slate-400">Collectors ({collectors.length})</p>
                  <p className="break-words text-slate-300">{collectors.join(', ') || '—'}</p>
                </div>
                <div className="border-t border-slate-800 pt-3">
                  <p className="mb-1 font-medium text-slate-400">Source timezones ({timezones.length})</p>
                  <p className="break-words text-slate-300">{timezones.join(', ') || '—'}</p>
                </div>
              </div>
            </DashboardPanel>
          </div>

          <DashboardPanel
            title="Event summaries"
            description="Individual security summaries, newest first."
            icon={ShieldAlert}
          >
            {newestFirst.length === 0 ? (
              <EmptyState description="No individual event summaries are available." compact />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[48rem] text-left text-xs">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="px-2 py-2 font-medium">Event time (UTC)</th>
                      <th className="px-2 py-2 font-medium">Category</th>
                      <th className="px-2 py-2 font-medium">Severity</th>
                      <th className="px-2 py-2 font-medium">Count</th>
                      <th className="px-2 py-2 font-medium">Window</th>
                      <th className="px-2 py-2 font-medium">Source</th>
                      <th className="px-2 py-2 font-medium">Context</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-300">
                    {newestFirst.map((record) => {
                      const { event_category, severity, count, window_seconds, context } = record.data;
                      return (
                        <tr key={record.payload_id} className="border-t border-slate-800 align-top">
                          <td className="whitespace-nowrap px-2 py-2 text-slate-400">
                            {fullTimestamp(record.event_time_utc)}
                          </td>
                          <td className="px-2 py-2">{event_category || '—'}</td>
                          <td className="px-2 py-2">
                            <SeverityBadge severity={severity} />
                          </td>
                          <td className="px-2 py-2">
                            {Number.isFinite(count) ? count : '—'}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2">
                            {Number.isFinite(window_seconds) ? `${window_seconds}s` : '—'}
                          </td>
                          <td className="whitespace-nowrap px-2 py-2 text-slate-400">{record.source_id}</td>
                          <td className="max-w-xs px-2 py-2 text-slate-400">{context || '—'}</td>
                        </tr>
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
