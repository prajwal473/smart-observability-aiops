import type { TenantId } from './common';

/** §12: standard success envelope. */
export interface ApiSuccessResponse<TData> {
  status: 'ok';
  data: TData;
}

/**
 * §14: the contract calls these "common" values rather than a closed enum,
 * so this stays `string`.
 */
export type ApiErrorCode = string;

/** §14. */
export interface ApiErrorResponse {
  status: 'error';
  error_code: ApiErrorCode;
  message: string;
  request_id: string;
}

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiErrorResponse;

/** §13: closed set. */
export type WebSocketMessageType =
  | 'metric_update'
  | 'health_state_change'
  | 'incident_update'
  | 'recommendation_update'
  | 'collector_status_change';

/**
 * §13: the contract fixes `type`, `tenant_id` and `payload`, but does not
 * define a distinct payload shape for every message type. Keep it generic
 * and specialize at the API/adapter layer once shapes are confirmed.
 */
export interface WebSocketMessage<TPayload = unknown> {
  type: WebSocketMessageType;
  tenant_id: TenantId;
  payload: TPayload;
}
