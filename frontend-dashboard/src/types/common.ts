/**
 * Semantic aliases for the scalar shapes documented in SHARED_CONTRACTS.md.
 * These are aliases of `string`, not new fields.
 */

/** ISO-8601 UTC string with a `Z` suffix. */
export type UtcTimestamp = string;

export type TenantId = string;
export type CollectorId = string;
export type SourceId = string;
export type PayloadId = string;

/** §4: `severity` is one of `low`, `medium`, `high`, `critical`. Reused by incidents (§7). */
export type Severity = 'low' | 'medium' | 'high' | 'critical';
