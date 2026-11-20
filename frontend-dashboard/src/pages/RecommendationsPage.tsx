import {
  Activity,
  Clock,
  Lightbulb,
  Link2,
  LoaderCircle,
  RefreshCw,
  Server,
} from 'lucide-react';
import { useMemo } from 'react';
import { DashboardPanel } from '../components/common/DashboardPanel';
import { EmptyState } from '../components/common/EmptyState';
import { MetricCard } from '../components/common/MetricCard';
import { PageHeader } from '../components/common/PageHeader';
import { useIncidents, useRecommendations } from '../hooks';
import type { ContributingSignal, Incident, IncidentStatus, Recommendation } from '../types';

const INCIDENT_STATUSES: IncidentStatus[] = ['open', 'acknowledged', 'resolved'];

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

function finite(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function formatScore(value: number | undefined): string {
  return finite(value) === undefined ? '—' : finite(value)!.toFixed(2);
}

function LoadingBlock() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-slate-950/40 px-4 py-10 text-sm text-slate-400"
    >
      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
      Loading recommendations…
    </div>
  );
}

function ErrorBlock({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4">
      <p className="text-sm font-medium text-rose-200">Could not load recommendations</p>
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

interface RecommendationCardProps {
  recommendation: Recommendation;
  incident?: Incident;
}

function RecommendationCard({ recommendation, incident }: RecommendationCardProps) {
  const confidence = finite(recommendation.confidence);
  const signals = Array.isArray(recommendation.contributing_signals)
    ? recommendation.contributing_signals
    : [];

  return (
    <DashboardPanel
      title={displayValue(recommendation.recommendation_id)}
      description={`Generated ${timestamp(recommendation.generated_at_utc)}`}
      icon={Lightbulb}
      className="h-full"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-cyan-300">
            <Link2 className="h-3 w-3" aria-hidden="true" />
            {displayValue(recommendation.incident_id)}
          </span>
          {incident ? (
            <>
              <span className="text-slate-400">{displayValue(incident.title)}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-slate-300">
                {displayValue(incident.status)}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-slate-300">
                {displayValue(incident.severity)}
              </span>
            </>
          ) : (
            <span className="text-slate-500">Linked incident record is not available</span>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-400">Confidence</span>
            <span className="font-semibold text-slate-200">{formatScore(confidence)}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-violet-400/80"
              style={{ width: confidence === undefined ? '0%' : `${confidence * 100}%` }}
            />
          </div>
        </div>

        <div>
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Recommendation text
          </p>
          <p className="text-xs leading-6 text-slate-300">{displayValue(recommendation.text)}</p>
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Contributing signals ({signals.length})
          </p>
          {signals.length === 0 ? (
            <EmptyState description="No contributing signals were recorded for this recommendation." compact />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[22rem] text-left text-xs">
                <thead className="text-slate-500">
                  <tr>
                    <th className="px-2 py-1.5 font-medium">Anomaly ID</th>
                    <th className="px-2 py-1.5 font-medium">Metric</th>
                    <th className="px-2 py-1.5 font-medium">Z-score</th>
                  </tr>
                </thead>
                <tbody className="text-slate-300">
                  {signals.map((signal: ContributingSignal, index) => (
                    <tr key={`${signal.anomaly_id}-${index}`} className="border-t border-slate-800">
                      <td className="px-2 py-1.5">{displayValue(signal.anomaly_id)}</td>
                      <td className="px-2 py-1.5">{displayValue(signal.metric)}</td>
                      <td className="px-2 py-1.5">{formatScore(finite(signal.z_score))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </DashboardPanel>
  );
}

export function RecommendationsPage() {
  const recommendationsResource = useRecommendations();
  const incidentResource = useIncidents();

  const loading = recommendationsResource.loading || incidentResource.loading;
  const loadError = recommendationsResource.error ?? incidentResource.error;
  const retryAll = () => {
    recommendationsResource.refetch();
    incidentResource.refetch();
  };

  const recommendations = useMemo(
    () =>
      recommendationsResource.data
        .slice()
        .sort((a, b) => timeValue(b.generated_at_utc) - timeValue(a.generated_at_utc)),
    [recommendationsResource.data],
  );

  const incidentById = useMemo(
    () => new Map(incidentResource.data.map((incident) => [incident.incident_id, incident])),
    [incidentResource.data],
  );

  const linkedIncidentIds = useMemo(
    () => new Set(recommendations.map((recommendation) => recommendation.incident_id).filter(Boolean)),
    [recommendations],
  );

  const signalCount = useMemo(
    () =>
      recommendations.reduce(
        (total, recommendation) =>
          total + (Array.isArray(recommendation.contributing_signals) ? recommendation.contributing_signals.length : 0),
        0,
      ),
    [recommendations],
  );

  const confidenceValues = useMemo(
    () =>
      recommendations
        .map((recommendation) => finite(recommendation.confidence))
        .filter((value): value is number => value !== undefined),
    [recommendations],
  );

  const linkedStatusCounts = useMemo(() => {
    const counts: Record<IncidentStatus, number> = { open: 0, acknowledged: 0, resolved: 0 };
    let unlinked = 0;
    for (const recommendation of recommendations) {
      const incident = incidentById.get(recommendation.incident_id);
      if (incident && incident.status in counts) counts[incident.status] += 1;
      else unlinked += 1;
    }
    return { counts, unlinked };
  }, [recommendations, incidentById]);

  const latest = recommendations[0];
  const confidenceRange =
    confidenceValues.length > 0
      ? {
          min: Math.min(...confidenceValues),
          max: Math.max(...confidenceValues),
          avg: confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length,
        }
      : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AIOps recommendations"
        title="Recommendations"
        description="Generated recommendations with confidence and the recorded signals behind them."
        icon={Lightbulb}
      />

      {loading ? (
        <LoadingBlock />
      ) : loadError ? (
        <ErrorBlock message={loadError.message} onRetry={retryAll} />
      ) : recommendations.length === 0 ? (
        <EmptyState
          description="No recommendations are available from the active data source."
          compact
        />
      ) : (
        <>
          <section className="space-y-3" aria-labelledby="recommendation-metrics-heading">
            <div className="flex items-center justify-between gap-4">
              <h2 id="recommendation-metrics-heading" className="text-sm font-semibold text-slate-200">
                Recommendation summary
              </h2>
              <span className="text-xs text-slate-500">From recorded recommendations</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Total recommendations" value={recommendations.length} icon={Lightbulb} />
              <MetricCard
                label="Linked incidents"
                value={linkedIncidentIds.size}
                hint="Unique incident_id values"
                icon={Link2}
              />
              <MetricCard label="Contributing signals" value={signalCount} icon={Activity} />
              <MetricCard
                label="Latest generated"
                value={latest ? timestamp(latest.generated_at_utc).slice(11) : undefined}
                hint={latest ? timestamp(latest.generated_at_utc) : undefined}
                icon={Clock}
              />
            </div>
          </section>

          <div className="grid gap-4 xl:grid-cols-2">
            <DashboardPanel
              title="Linked incident status"
              description="Status of the incidents referenced by these recommendations."
              icon={Server}
            >
              <div className="space-y-2">
                {INCIDENT_STATUSES.map((status) => (
                  <div
                    key={status}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2"
                  >
                    <span className="text-xs font-medium text-slate-300">{status}</span>
                    <span className="text-xs font-semibold text-slate-200">
                      {linkedStatusCounts.counts[status]}
                    </span>
                  </div>
                ))}
                {linkedStatusCounts.unlinked > 0 && (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-2">
                    <span className="text-xs font-medium text-slate-400">No matching incident record</span>
                    <span className="text-xs font-semibold text-slate-200">
                      {linkedStatusCounts.unlinked}
                    </span>
                  </div>
                )}
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Recommendations have no documented status or category field; this breakdown comes from linked
                incident records.
              </p>
            </DashboardPanel>

            <DashboardPanel
              title="Confidence range"
              description="Values recorded on the available recommendations."
              icon={Activity}
            >
              {confidenceRange ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-3">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">Minimum</p>
                    <p className="mt-1 text-lg font-semibold text-slate-100">
                      {formatScore(confidenceRange.min)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-3">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">Maximum</p>
                    <p className="mt-1 text-lg font-semibold text-slate-100">
                      {formatScore(confidenceRange.max)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800 bg-slate-950/40 px-3 py-3">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500">Average</p>
                    <p className="mt-1 text-lg font-semibold text-slate-100">
                      {formatScore(confidenceRange.avg)}
                    </p>
                  </div>
                </div>
              ) : (
                <EmptyState description="No finite confidence values were recorded." compact />
              )}
            </DashboardPanel>
          </div>

          <section className="space-y-3" aria-labelledby="recommendation-feed-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="recommendation-feed-heading" className="text-sm font-semibold text-slate-200">
                Recommendation feed
              </h2>
              <span className="text-xs text-slate-500">Newest generated first</span>
            </div>
            <div className="grid gap-4 xl:grid-cols-2">
              {recommendations.map((recommendation) => (
                <RecommendationCard
                  key={recommendation.recommendation_id}
                  recommendation={recommendation}
                  incident={incidentById.get(recommendation.incident_id)}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
