import type { Severity, SourceId, TenantId, UtcTimestamp } from './common';

/** §7: closed set. */
export type IncidentStatus = 'open' | 'acknowledged' | 'resolved';

/** §7. */
export interface Incident {
  incident_id: string;
  tenant_id: TenantId;
  title: string;
  /** §7 shows `high`; the only documented severity enum is §4. */
  severity: Severity;
  status: IncidentStatus;
  opened_at_utc: UtcTimestamp;
  updated_at_utc: UtcTimestamp;
  affected_source_ids: SourceId[];
  contributing_anomaly_ids: string[];
  recommendation_id: string;
}

/** §8. */
export interface Anomaly {
  anomaly_id: string;
  tenant_id: TenantId;
  source_id: SourceId;
  /** Examples use metric names such as `cpu_pct`; not a closed enum. */
  metric: string;
  observed_value: number;
  baseline_mean: number;
  baseline_std: number;
  z_score: number;
  detected_at_utc: UtcTimestamp;
  event_time_utc: UtcTimestamp;
}

/** §9: element of `contributing_signals`. */
export interface ContributingSignal {
  anomaly_id: string;
  /** Examples use metric names such as `cpu_pct`; not a closed enum. */
  metric: string;
  z_score: number;
}

/** §9. */
export interface Recommendation {
  recommendation_id: string;
  tenant_id: TenantId;
  incident_id: string;
  text: string;
  confidence: number;
  contributing_signals: ContributingSignal[];
  generated_at_utc: UtcTimestamp;
}
