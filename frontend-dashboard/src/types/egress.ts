import type { CollectorId, PayloadId, UtcTimestamp } from './common';

/** §11. */
export interface EgressAudit {
  audit_id: string;
  collector_id: CollectorId;
  payload_id: PayloadId;
  fields_sent: string[];
  /** Field names that were removed/redacted, not raw values. */
  fields_redacted: string[];
  content_hash: string;
  queued_at_utc: UtcTimestamp;
  sent_at_utc: UtcTimestamp;
}
