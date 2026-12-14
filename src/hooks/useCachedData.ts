/**
 * Cached Data Hook
 * Provides data fetching with automatic caching
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { apiCache, CACHE_TTL } from "../utils/cache";

interface UseCachedDataOptions<T> {
  cacheKey: string;
  fetcher: () => Promise<T>;
  ttl?: number;
  enabled?: boolean;
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
}

interface UseCachedDataResult<T> {
  data: T | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
  refetch: (forceRefresh?: boolean) => Promise<void>;
  invalidate: () => Promise<void>;
}

export function useCachedData<T>({
  cacheKey,
  fetcher,
  ttl = CACHE_TTL.MEDIUM,
  enabled = true,
  onSuccess,
  onError,
}: UseCachedDataOptions<T>): UseCachedDataResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mountedRef = useRef(true);
  const fetchingRef = useRef(false);

  const fetchData = useCallback(
    async (forceRefresh = false) => {
      if (fetchingRef.current) return;
      fetchingRef.current = true;

      try {
        if (!forceRefresh) {
          setIsLoading(true);
        } else {
          setIsRefreshing(true);
        }
        setError(null);

        const result = await apiCache.getOrFetch(cacheKey, fetcher, {
          ttl,
          forceRefresh,
        });

        if (mountedRef.current) {
          setData(result);
          onSuccess?.(result);
        }
      } catch (err) {
        if (mountedRef.current) {
          const error = err instanceof Error ? err : new Error(String(err));
          setError(error);
          onError?.(error);
        }
      } finally {
        if (mountedRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
        fetchingRef.current = false;
      }
    },
    [cacheKey, fetcher, ttl, onSuccess, onError],
  );

  const refetch = useCallback(
    async (forceRefresh = true) => {
      await fetchData(forceRefresh);
    },
    [fetchData],
  );

  const invalidate = useCallback(async () => {
    await apiCache.remove(cacheKey);
    setData(null);
  }, [cacheKey]);

  useEffect(() => {
    mountedRef.current = true;

    if (enabled) {
      fetchData(false);
    }

    return () => {
      mountedRef.current = false;
    };
  }, [enabled, fetchData]);

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    refetch,
    invalidate,
  };
}

/**
 * Hook for cached list data with pagination support
 */
interface UseCachedListOptions<T> extends Omit<
  UseCachedDataOptions<T[]>,
  "fetcher"
> {
  fetcher: (
    page: number,
    perPage: number,
  ) => Promise<{ data: T[]; hasMore: boolean }>;
  perPage?: number;
}

interface UseCachedListResult<T> extends Omit<
  UseCachedDataResult<T[]>,
  "data"
> {
  data: T[];
  hasMore: boolean;
  loadMore: () => Promise<void>;
  isLoadingMore: boolean;
}

export function useCachedList<T>({
  cacheKey,
  fetcher,
  ttl = CACHE_TTL.MEDIUM,
  enabled = true,
  perPage = 20,
  onSuccess,
  onError,
}: UseCachedListOptions<T>): UseCachedListResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);

  const mountedRef = useRef(true);

  const fetchPage = useCallback(
    async (pageNum: number, forceRefresh = false) => {
      try {
        const pageCacheKey = `${cacheKey}:page:${pageNum}`;

        const result = await apiCache.getOrFetch(
          pageCacheKey,
          () => fetcher(pageNum, perPage),
          { ttl, forceRefresh },
        );

        if (mountedRef.current) {
          if (pageNum === 1) {
            setData(result.data);
          } else {
            setData((prev) => [...prev, ...result.data]);
          }
          setHasMore(result.hasMore);
          onSuccess?.(result.data);
        }
      } catch (err) {
        if (mountedRef.current) {
          const error = err instanceof Error ? err : new Error(String(err));
          setError(error);
          onError?.(error);
        }
      }
    },
    [cacheKey, fetcher, perPage, ttl, onSuccess, onError],
  );

  const loadInitial = useCallback(
    async (forceRefresh = false) => {
      if (!forceRefresh) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      setPage(1);

      await fetchPage(1, forceRefresh);

      if (mountedRef.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [fetchPage],
  );

  const loadMore = useCallback(async () => {
    if (!hasMore || isLoadingMore) return;

    setIsLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);

    await fetchPage(nextPage);

    if (mountedRef.current) {
      setIsLoadingMore(false);
    }
  }, [hasMore, isLoadingMore, page, fetchPage]);

  const refetch = useCallback(
    async (forceRefresh = true) => {
      await loadInitial(forceRefresh);
    },
    [loadInitial],
  );

  const invalidate = useCallback(async () => {
    await apiCache.clearByPattern(cacheKey);
    setData([]);
    setPage(1);
    setHasMore(true);
  }, [cacheKey]);

  useEffect(() => {
    mountedRef.current = true;

    if (enabled) {
      loadInitial(false);
    }

    return () => {
      mountedRef.current = false;
    };
  }, [enabled, loadInitial]);

  return {
    data,
    isLoading,
    isRefreshing,
    isLoadingMore,
    hasMore,
    error,
    refetch,
    invalidate,
    loadMore,
  };
}

export default useCachedData;
