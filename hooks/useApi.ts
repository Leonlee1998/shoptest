/**
 * hooks/useApi.ts
 *
 * Generic hook for data fetching.
 *
 * Usage:
 *   const { data, loading, error, refetch } = useApi(
 *     () => productService.list({ page, search }),
 *     [page, search]          // deps — refetch when these change
 *   );
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useApi<T>(
  fetcher: () => Promise<T>,
  deps: unknown[] = []
): UseApiState<T> & { refetch: () => void } {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: true,
    error: null,
  });

  // Use a counter to trigger manual refetches without changing deps
  const [refetchCount, setRefetchCount] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));

    fetcherRef.current()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const msg =
            err instanceof ApiError
              ? err.message
              : err instanceof Error
              ? err.message
              : "發生未知錯誤";
          setState({ data: null, loading: false, error: msg });
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, refetchCount]);

  const refetch = useCallback(() => setRefetchCount((c) => c + 1), []);

  return { ...state, refetch };
}

// ─── useMutation ─────────────────────────────────────────────────────────────
/**
 * Wraps an async action (POST / PUT / DELETE).
 *
 * Usage:
 *   const { mutate, loading, error } = useMutation(
 *     (body) => productService.create(body),
 *     { onSuccess: () => refetch() }
 *   );
 */
interface UseMutationOptions<T> {
  onSuccess?: (data: T) => void;
  onError?: (msg: string) => void;
}

export function useMutation<TInput, TOutput>(
  action: (input: TInput) => Promise<TOutput>,
  options: UseMutationOptions<TOutput> = {}
) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const actionRef = useRef(action);
  actionRef.current = action;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const mutate = useCallback(async (input: TInput) => {
    setLoading(true);
    setError(null);
    try {
      const data = await actionRef.current(input);
      optionsRef.current.onSuccess?.(data);
      return data;
    } catch (err: unknown) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : "操作失敗";
      setError(msg);
      optionsRef.current.onError?.(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { mutate, loading, error };
}
