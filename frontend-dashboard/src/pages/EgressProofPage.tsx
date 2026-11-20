import {
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  Fingerprint,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { useEgressAudit } from '../hooks';
import type { EgressAudit } from '../types';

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

function fieldList(fields: string[] | undefined): string[] {
  return Array.isArray(fields) ? fields.filter((field): field is string => typeof field === 'string' && !!field.trim()) : [];
}

function fieldCounts(records: EgressAudit[], key: 'fields_sent' | 'fields_redacted') {
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const field of fieldList(record[key])) {
      counts.set(field, (counts.get(field) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([field, count]) => ({ field, count }))
    .sort((a, b) => b.count - a.count || a.field.localeCompare(b.field));
}

function FieldListPanel({
  title,
  description,
  icon,
  rows,
  tone,
}: {
  title: string;
  description: string;
  icon: typeof FileCheck2;
  rows: { field: string; count: number }[];
  tone: 'sent' | 'redacted';
}) {
  return (
    <DashboardPanel title={title} description={description} icon={icon} className="h-full">
      {rows.length === 0 ? (
        <EmptyState description="No field names were recorded for this category." compact />
      ) : (
        <div className="flex flex-wrap gap-2">
          {rows.map(({ field, count }) => (
            <span
              key={field}
              title={`${field} — recorded in ${count} audit record${count === 1 ? '' : 's'}`}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] ${
                tone === 'sent'
                  ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              {field}
              <span className="text-[10px] opacity-70">×{count}</span>
            </span>
          ))}
        </div>
      )}
    </DashboardPanel>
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
      Loading egress audit records…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load egress audit records</p>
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

interface AuditRowProps {
  audit: EgressAudit;
  expanded: boolean;
  onToggle: () => void;
}

function AuditRow({ audit, expanded, onToggle }: AuditRowProps) {
  const sent = fieldList(audit.fields_sent);
  const redacted = fieldList(audit.fields_redacted);

  return (
    <>
      <tr className="border-t border-slate-800 align-top">
        <td className="whitespace-nowrap px-2 py-2 font-medium text-slate-200">
          {displayValue(audit.audit_id)}
        </td>
        <td className="max-w-xs break-all px-2 py-2 font-mono text-[11px] text-slate-400">
          {displayValue(audit.payload_id)}
        </td>
        <td className="whitespace-nowrap px-2 py-2 text-slate-400">
          {displayValue(audit.collector_id)}
        </td>
        <td className="px-2 py-2 text-center text-slate-300">{sent.length}</td>
        <td className="px-2 py-2 text-center text-rose-300">{redacted.length}</td>
        <td className="whitespace-nowrap px-2 py-2 text-slate-400">{timestamp(audit.queued_at_utc)}</td>
        <td className="whitespace-nowrap px-2 py-2 text-slate-400">{timestamp(audit.sent_at_utc)}</td>
        <td className="px-2 py-2">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-xs text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
          >
            {expanded ? 'Hide' : 'Evidence'}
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
          <td colSpan={8} className="px-4 py-4">
            <div className="grid gap-4 lg:grid-cols-2">
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                  Fields sent ({sent.length})
                </p>
                {sent.length === 0 ? (
                  <p className="text-xs text-slate-500">No fields were recorded as sent.</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {sent.map((field) => (
                      <li
                        key={field}
                        className="rounded border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 font-mono text-[11px] text-cyan-200"
                      >
                        {field}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
                  Fields redacted ({redacted.length})
                </p>
                {redacted.length === 0 ? (
                  <p className="text-xs text-slate-500">No fields were recorded as redacted.</p>
                ) : (
                  <ul className="flex flex-wrap gap-1.5">
                    {redacted.map((field) => (
                      <li
                        key={field}
                        className="rounded border border-rose-500/30 bg-rose-500/10 px-2 py-1 font-mono text-[11px] text-rose-200"
                      >
                        {field}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="mt-4 border-t border-slate-800 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Recorded content hash
              </p>
              <p className="mt-1 break-all font-mono text-xs text-slate-300">
                {displayValue(audit.content_hash)}
              </p>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

export function EgressProofPage() {
  const { data, loading, error, refetch } = useEgressAudit();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const audits = useMemo(
    () => data.slice().sort((a, b) => timeValue(b.sent_at_utc) - timeValue(a.sent_at_utc)),
    [data],
  );

  const sentCounts = useMemo(() => fieldCounts(audits, 'fields_sent'), [audits]);
  const redactedCounts = useMemo(() => fieldCounts(audits, 'fields_redacted'), [audits]);

  const uniqueCollectors = useMemo(
    () => new Set(audits.map((audit) => audit.collector_id).filter(Boolean)).size,
    [audits],
  );
  const uniquePayloads = useMemo(
    () => new Set(audits.map((audit) => audit.payload_id).filter(Boolean)).size,
    [audits],
  );
  const latest = audits[0];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Egress proof"
        title="Egress Proof Panel"
        description="Auditable evidence of the metadata transmitted by collectors and the field names redacted before transmission."
        icon={ShieldCheck}
      />

      {loading ? (
        <LoadingBlock />
      ) : error ? (
        <ErrorBlock message={error.message} onRetry={refetch} />
      ) : audits.length === 0 ? (
        <EmptyState
          description="No egress audit records are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="egress-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="egress-metrics-heading" className="text-sm font-semibold text-slate-200">
                Audit summary
              </h2>
              <span className="text-xs text-slate-500">From recorded audit entries</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Audit records" value={audits.length} icon={ShieldCheck} />
              <MetricCard
                label="Unique payloads"
                value={uniquePayloads}
                hint={`${uniqueCollectors} collector(s)`}
                icon={Fingerprint}
              />
              <MetricCard
                label="Fields sent"
                value={sentCounts.length}
                hint="Distinct field names"
                icon={FileCheck2}
              />
              <MetricCard
                label="Fields redacted"
                value={redactedCounts.length}
                hint="Distinct field names"
                icon={FileCheck2}
              />
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <FieldListPanel
              title="Transmitted fields"
              description="Field names recorded as sent, with the number of audit records containing each."
              icon={FileCheck2}
              rows={sentCounts}
              tone="sent"
            />
            <FieldListPanel
              title="Redacted fields"
              description="Field names recorded as removed before transmission, with occurrence counts."
              icon={ShieldCheck}
              rows={redactedCounts}
              tone="redacted"
            />
          </div>

          <DashboardPanel
            title="Evidence limitation"
            description="Scope of the raw-versus-sent proof available from the contract."
            icon={ShieldCheck}
          >
            <p className="text-xs leading-6 text-slate-400">
              The audit contract records <strong className="text-slate-300">field names only</strong> —{' '}
              <code className="text-cyan-300">fields_sent</code> and{' '}
              <code className="text-rose-300">fields_redacted</code>. It contains no raw payload values, so a
              value-level raw-versus-sent comparison cannot be shown. The evidence above is a field-name-level
              comparison derived from recorded audit entries; no payload bodies or detail response shape were
              invented.
            </p>
          </DashboardPanel>

          <DashboardPanel
            title="Egress audit trail"
            description="Recorded transmissions, newest sent first. Select Evidence to inspect field-level details."
            icon={FileCheck2}
            actions={
              latest && (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Latest sent {timestamp(latest.sent_at_utc)}
                </span>
              )
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[56rem] text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-2 py-2 font-medium">Audit ID</th>
                    <th className="px-2 py-2 font-medium">Payload ID</th>
                    <th className="px-2 py-2 font-medium">Collector</th>
                    <th className="px-2 py-2 font-medium">Sent fields</th>
                    <th className="px-2 py-2 font-medium">Redacted</th>
                    <th className="px-2 py-2 font-medium">Queued (UTC)</th>
                    <th className="px-2 py-2 font-medium">Sent (UTC)</th>
                    <th className="px-2 py-2 font-medium">Evidence</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {audits.map((audit) => (
                    <AuditRow
                      key={audit.audit_id}
                      audit={audit}
                      expanded={expandedId === audit.audit_id}
                      onToggle={() => setExpandedId(expandedId === audit.audit_id ? null : audit.audit_id)}
                    />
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
