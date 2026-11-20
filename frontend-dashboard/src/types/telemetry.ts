import type {
  CollectorId,
  PayloadId,
  Severity,
  SourceId,
  TenantId,
  UtcTimestamp,
} from './common';

/** §1: closed set of envelope event types. */
export type TelemetryEventType =
  | 'infrastructure_metrics'
  | 'network_metrics'
  | 'security_events'
  | 'collector_heartbeat';

/** §2: allow-listed infrastructure fields only. */
export interface InfrastructureMetrics {
  cpu_pct: number;
  memory_pct: number;
  disk_pct: number;
  service_available: boolean;
  service_name: string;
}

/** §3: closed set. */
export type ConnectivityStatus = 'up' | 'degraded' | 'down';

/** §3. */
export interface NetworkMetrics {
  bandwidth_mbps: number;
  latency_ms: number;
  packet_loss_pct: number;
  connectivity_status: ConnectivityStatus;
}

/** §4. */
export interface SecurityEvent {
  /**
   * Contract lists examples (`auth_failure_burst`, `suspicious_activity`,
   * `connectivity_breach_attempt`) but does not define a closed enum.
   */
  event_category: string;
  severity: Severity;
  count: number;
  window_seconds: number;
  context: string;
}

/** §5: closed set. */
export type ConfigStatus = 'valid' | 'pending_update' | 'invalid';

/** §5. */
export interface CollectorHeartbeat {
  collector_version: string;
  resource_cpu_pct: number;
  resource_memory_mb: number;
  config_status: ConfigStatus;
  last_successful_send_utc: UtcTimestamp;
}

/** §1: envelope fields shared by every event type. */
export interface TelemetryEnvelopeBase {
  payload_id: PayloadId;
  tenant_id: TenantId;
  collector_id: CollectorId;
  source_id: SourceId;
  event_time_utc: UtcTimestamp;
  /** IANA timezone string, e.g. `Asia/Kolkata`. */
  source_timezone: string;
  received_at_utc: UtcTimestamp;
}

/**
 * §1: `data` is one of the typed payloads matching `event_type`.
 * Modeled as a discriminated union so the pairing cannot drift.
 */
export type TelemetryEnvelope =
  | (TelemetryEnvelopeBase & {
      event_type: 'infrastructure_metrics';
      data: InfrastructureMetrics;
    })
  | (TelemetryEnvelopeBase & {
      event_type: 'network_metrics';
      data: NetworkMetrics;
    })
  | (TelemetryEnvelopeBase & {
      event_type: 'security_events';
      data: SecurityEvent;
    })
  | (TelemetryEnvelopeBase & {
      event_type: 'collector_heartbeat';
      data: CollectorHeartbeat;
    });

export type TelemetryEventData =
  | InfrastructureMetrics
  | NetworkMetrics
  | SecurityEvent
  | CollectorHeartbeat;
