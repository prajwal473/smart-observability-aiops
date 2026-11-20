import type { TenantId, UtcTimestamp } from './common';

/** §10: closed set. */
export type HealthStateValue = 'Excellent' | 'Good' | 'Fair' | 'Poor';

/** §10: closed set. */
export type HealthEntityType = 'source' | 'collector' | 'tenant_fleet';

/** §10. */
export interface HealthState {
  entity_id: string;
  entity_type: HealthEntityType;
  tenant_id: TenantId;
  state: HealthStateValue;
  reason: string;
  changed_at_utc: UtcTimestamp;
  stale: boolean;
}
