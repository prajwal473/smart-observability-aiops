export interface FrontendConfig {
  useMock: boolean;
  apiBaseUrl: string;
  wsUrl: string;
}

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) {
    return fallback;
  }

  return value.trim().toLowerCase() === 'true';
};

/**
 * Centralized environment configuration.
 * Components must import this module instead of reading import.meta.env directly.
 */
export const frontendConfig: FrontendConfig = {
  useMock: parseBoolean(import.meta.env.VITE_USE_MOCK, true),
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000',
  wsUrl: import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000/v1/stream',
};
