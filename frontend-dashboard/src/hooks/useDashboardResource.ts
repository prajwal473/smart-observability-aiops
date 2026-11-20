import { useCallback, useEffect, useRef, useState } from 'react';

export interface DashboardResource<T> {
  data: T[];
  loading: boolean;
  error: Error | null;
  refetch: () => void;
}

export interface DashboardResourceOptions {
  /** Changing this value triggers a fresh request. */
  key?: string;
}

function toError(cause: unknown): Error {
  return cause instanceof Error ? cause : new Error(String(cause));
}

/**
 * Shared loader for every dashboard resource. Guards against updates after unmount
 * and ignores responses from superseded requests.
 */
export function useDashboardResource<T>(
  load: () => Promise<T[]>,
  { key = '' }: DashboardResourceOptions = {},
): DashboardResource<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refetch = useCallback(() => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    void (async () => {
      try {
        const records = await loadRef.current();
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setData(records);
        setLoading(false);
      } catch (cause) {
        if (!mountedRef.current || requestId !== requestIdRef.current) return;
        setData([]);
        setError(toError(cause));
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch, key]);

  return { data, loading, error, refetch };
}
