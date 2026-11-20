import type { CollectorId, TenantId, UtcTimestamp } from './common';
import type { HealthStateValue } from './health';
import type { ConfigStatus } from './telemetry';

/** §6: SaaS-computed collector status (not sent by the collector). */
export interface CollectorStatus {
  collector_id: CollectorId;
  tenant_id: TenantId;
  online: boolean;
  last_seen_utc: UtcTimestamp;
  collector_version: string;
  resource_cpu_pct: number;
  resource_memory_mb: number;
  config_status: ConfigStatus;
  /** §6 shows `Excellent`; the closed set is defined in §10. */
  health_state: HealthStateValue;
}
