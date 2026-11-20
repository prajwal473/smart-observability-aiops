import { frontendConfig, type FrontendConfig } from './config';
import type {
  CollectorStatus,
  EgressAudit,
  Incident,
  IncidentStatus,
  Recommendation,
  SourceId,
  TelemetryEnvelope,
  TelemetryEventType,
  UtcTimestamp,
} from '../types';

export type DataSourceMode = 'mock' | 'live';

export interface DataSourceInfo {
  mode: DataSourceMode;
  config: FrontendConfig;
}

/** Documented query parameters for GET /v1/metrics/infrastructure|network and /v1/security/events. */
export interface TelemetryQuery {
  source_id?: SourceId;
  /** Filters on `event_time_utc`, which the contract documents as the range field. */
  from?: UtcTimestamp;
  to?: UtcTimestamp;
}

/** Documented `status` filter for GET /v1/incidents. `from`/`to` are omitted because the contract does not say which timestamp they apply to. */
export interface IncidentQuery {
  status?: IncidentStatus;
}

/** Documented query parameter for GET /v1/recommendations. */
export interface RecommendationQuery {
  incident_id?: string;
}

/**
 * The single read contract used by components. Mock and REST implementations are
 * interchangeable, so UI code never knows which one is active.
 */
export interface DashboardDataClient {
  getInfrastructureMetrics(query?: TelemetryQuery): Promise<TelemetryEnvelope[]>;
  getNetworkMetrics(query?: TelemetryQuery): Promise<TelemetryEnvelope[]>;
  getSecurityEvents(query?: TelemetryQuery): Promise<TelemetryEnvelope[]>;
  getCollectorStatuses(): Promise<CollectorStatus[]>;
  getIncidents(query?: IncidentQuery): Promise<Incident[]>;
  getRecommendations(query?: RecommendationQuery): Promise<Recommendation[]>;
  getEgressAudit(): Promise<EgressAudit[]>;
}

/** Transport failures and contract-invalid responses are surfaced to callers as ApiClientError. */
export class ApiClientError extends Error {
  readonly code: string;

  constructor(message: string, code: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ApiClientError';
    this.code = code;
  }
}

const MOCK_FILES = {
  infrastructureNormal: 'mock/infra_metrics_normal.json',
  infrastructureSpike: 'mock/infra_metrics_cpu_spike.json',
  network: 'mock/network_metrics_latency_spike.json',
  security: 'mock/security_auth_failure_burst.json',
  collectors: 'mock/collector_heartbeat_sequence.json',
  incidents: 'mock/incidents_sample.json',
  recommendations: 'mock/recommendations_sample.json',
  egressAudit: 'mock/egress_audit_sample.json',
} as const;

/** Validates the documented `{ status: "ok", data: [...] }` success envelope (contract §12). */
function parseSuccessEnvelope<T>(payload: unknown, source: string): T[] {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new ApiClientError(`'${source}' response must be an object`, 'INVALID_RESPONSE');
  }

  const envelope = payload as Record<string, unknown>;

  if (envelope.status === 'error') {
    const code = typeof envelope.error_code === 'string' ? envelope.error_code : 'API_ERROR';
    const message =
      typeof envelope.message === 'string' ? envelope.message : 'no error message supplied';
    throw new ApiClientError(`API error ${code}: ${message}`, code);
  }

  if (envelope.status !== 'ok') {
    throw new ApiClientError(`'${source}' has an unexpected status`, 'INVALID_RESPONSE');
  }

  if (!Array.isArray(envelope.data)) {
    throw new ApiClientError(`'${source}' data must be an array`, 'INVALID_RESPONSE');
  }

  envelope.data.forEach((record, index) => {
    if (typeof record !== 'object' || record === null || Array.isArray(record)) {
      throw new ApiClientError(`'${source}' data[${index}] must be an object`, 'INVALID_RESPONSE');
    }
  });

  return envelope.data as T[];
}

async function fetchMockRecords<T>(file: string): Promise<T[]> {
  const url = `${import.meta.env.BASE_URL}${file}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (cause) {
    throw new ApiClientError(`Could not load mock fixture '${file}'`, 'MOCK_FETCH_FAILED', {
      cause,
    });
  }

  if (!response.ok) {
    throw new ApiClientError(
      `Mock fixture '${file}' returned HTTP ${response.status} ${response.statusText}`.trim(),
      'MOCK_HTTP_ERROR',
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (cause) {
    throw new ApiClientError(`Mock fixture '${file}' is not valid JSON`, 'MOCK_INVALID_JSON', {
      cause,
    });
  }

  return parseSuccessEnvelope<T>(payload, file);
}

const asUtc = (value: string): number => Date.parse(value);

function filterTelemetry(records: TelemetryEnvelope[], query: TelemetryQuery): TelemetryEnvelope[] {
  const { source_id, from, to } = query;

  return records
    .filter((record) => !source_id || record.source_id === source_id)
    .filter((record) => !from || asUtc(record.event_time_utc) >= asUtc(from))
    .filter((record) => !to || asUtc(record.event_time_utc) <= asUtc(to))
    .sort((a, b) => asUtc(a.event_time_utc) - asUtc(b.event_time_utc));
}

/** Loads one event type and rejects a fixture whose records do not match its documented endpoint. */
async function getTelemetry(
  files: readonly string[],
  expectedType: TelemetryEventType,
  query: TelemetryQuery,
): Promise<TelemetryEnvelope[]> {
  const batches = await Promise.all(
    files.map((file) => fetchMockRecords<TelemetryEnvelope>(file)),
  );
  const records = batches.flat();

  const wrongType = records.find((record) => record.event_type !== expectedType);
  if (wrongType) {
    throw new ApiClientError(
      `Expected event_type '${expectedType}' but found '${wrongType.event_type}'`,
      'INVALID_RESPONSE',
    );
  }

  return filterTelemetry(records, query);
}

const mockClient: DashboardDataClient = {
  // The API exposes one infrastructure endpoint; these fixtures are consecutive
  // scenario slices, so they are served as one time-ordered series.
  getInfrastructureMetrics: (query = {}) =>
    getTelemetry(
      [MOCK_FILES.infrastructureNormal, MOCK_FILES.infrastructureSpike],
      'infrastructure_metrics',
      query,
    ),
  getNetworkMetrics: (query = {}) => getTelemetry([MOCK_FILES.network], 'network_metrics', query),
  getSecurityEvents: (query = {}) => getTelemetry([MOCK_FILES.security], 'security_events', query),
  getCollectorStatuses: () => fetchMockRecords<CollectorStatus>(MOCK_FILES.collectors),
  getIncidents: async (query = {}) => {
    const incidents = await fetchMockRecords<Incident>(MOCK_FILES.incidents);
    return incidents.filter((incident) => !query.status || incident.status === query.status);
  },
  getRecommendations: async (query = {}) => {
    const recommendations = await fetchMockRecords<Recommendation>(MOCK_FILES.recommendations);
    return recommendations.filter(
      (recommendation) => !query.incident_id || recommendation.incident_id === query.incident_id,
    );
  },
  getEgressAudit: () => fetchMockRecords<EgressAudit>(MOCK_FILES.egressAudit),
};

/** Live mode fails explicitly instead of silently falling back to fixtures. */
function notImplemented(operation: string): never {
  throw new ApiClientError(
    `Live REST adapter for ${operation} is not implemented yet. Set VITE_USE_MOCK=true, or ` +
      'complete the REST adapter once the auth/token flow is defined.',
    'LIVE_CLIENT_NOT_IMPLEMENTED',
  );
}

const liveClient: DashboardDataClient = {
  getInfrastructureMetrics: async () => notImplemented('getInfrastructureMetrics'),
  getNetworkMetrics: async () => notImplemented('getNetworkMetrics'),
  getSecurityEvents: async () => notImplemented('getSecurityEvents'),
  getCollectorStatuses: async () => notImplemented('getCollectorStatuses'),
  getIncidents: async () => notImplemented('getIncidents'),
  getRecommendations: async () => notImplemented('getRecommendations'),
  getEgressAudit: async () => notImplemented('getEgressAudit'),
};

/** Single swappable entry point selected by VITE_USE_MOCK. */
export const dashboardApi: DashboardDataClient = frontendConfig.useMock ? mockClient : liveClient;

/** Named wrappers for callers that prefer direct function imports. */
export const getInfrastructureMetrics = (query?: TelemetryQuery) =>
  dashboardApi.getInfrastructureMetrics(query);
export const getNetworkMetrics = (query?: TelemetryQuery) => dashboardApi.getNetworkMetrics(query);
export const getSecurityEvents = (query?: TelemetryQuery) => dashboardApi.getSecurityEvents(query);
export const getCollectorStatuses = () => dashboardApi.getCollectorStatuses();
export const getIncidents = (query?: IncidentQuery) => dashboardApi.getIncidents(query);
export const getRecommendations = (query?: RecommendationQuery) =>
  dashboardApi.getRecommendations(query);
export const getEgressAudit = () => dashboardApi.getEgressAudit();

export const dataSource: DataSourceInfo = {
  mode: frontendConfig.useMock ? 'mock' : 'live',
  config: frontendConfig,
};
