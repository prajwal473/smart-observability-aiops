import {
  dashboardApi,
  type IncidentQuery,
  type RecommendationQuery,
  type TelemetryQuery,
} from '../api/client';
import type {
  CollectorStatus,
  EgressAudit,
  Incident,
  Recommendation,
  TelemetryEnvelope,
} from '../types';
import { useDashboardResource } from './useDashboardResource';

const telemetryKey = (query?: TelemetryQuery): string =>
  `${query?.source_id ?? ''}|${query?.from ?? ''}|${query?.to ?? ''}`;

export function useInfrastructureMetrics(query?: TelemetryQuery) {
  return useDashboardResource<TelemetryEnvelope>(
    () => dashboardApi.getInfrastructureMetrics(query),
    { key: telemetryKey(query) },
  );
}

export function useNetworkMetrics(query?: TelemetryQuery) {
  return useDashboardResource<TelemetryEnvelope>(() => dashboardApi.getNetworkMetrics(query), {
    key: telemetryKey(query),
  });
}

export function useSecurityEvents(query?: TelemetryQuery) {
  return useDashboardResource<TelemetryEnvelope>(() => dashboardApi.getSecurityEvents(query), {
    key: telemetryKey(query),
  });
}

export function useCollectorStatuses() {
  return useDashboardResource<CollectorStatus>(() => dashboardApi.getCollectorStatuses());
}

export function useIncidents(query?: IncidentQuery) {
  return useDashboardResource<Incident>(() => dashboardApi.getIncidents(query), {
    key: query?.status ?? '',
  });
}

export function useRecommendations(query?: RecommendationQuery) {
  return useDashboardResource<Recommendation>(() => dashboardApi.getRecommendations(query), {
    key: query?.incident_id ?? '',
  });
}

export function useEgressAudit() {
  return useDashboardResource<EgressAudit>(() => dashboardApi.getEgressAudit());
}
