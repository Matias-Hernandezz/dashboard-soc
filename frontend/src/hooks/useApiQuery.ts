import { useQuery, type QueryKey, type UseQueryOptions } from "@tanstack/react-query";
import { useEffect } from "react";

import { useApiMeta } from "@/context/ApiMetaContext";
import { useDateRange } from "@/context/DateRangeContext";
import type { ApiEnvelope, QueryParams } from "@/lib/types";

const REFETCH_MS = 30_000;

export function useSocQuery<T>(
  key: QueryKey,
  fetcher: (params: { from?: string; to?: string }) => Promise<ApiEnvelope<T>>,
  options?: Omit<UseQueryOptions<ApiEnvelope<T>, Error>, "queryKey" | "queryFn">,
) {
  const { queryParams } = useDateRange();
  const { registerMeta } = useApiMeta();

  const result = useQuery({
    queryKey: [...key, queryParams.from ?? null, queryParams.to ?? null],
    queryFn: () => fetcher(queryParams),
    refetchInterval: REFETCH_MS,
    staleTime: 15_000,
    ...options,
  });

  useEffect(() => {
    if (result.data) {
      registerMeta({
        generated_at: result.data.generated_at,
        data_range: result.data.data_range,
        git_commit: result.data.git_commit,
      });
    }
  }, [result.data, registerMeta]);

  return result;
}

export function useSocQueryParams<T>(
  key: QueryKey,
  fetcher: (params: QueryParams) => Promise<ApiEnvelope<T>>,
  extraParams: QueryParams,
  options?: Omit<UseQueryOptions<ApiEnvelope<T>, Error>, "queryKey" | "queryFn">,
) {
  const { queryParams } = useDateRange();
  const { registerMeta } = useApiMeta();

  const merged: QueryParams = {
    ...extraParams,
    from: queryParams.from,
    to: queryParams.to,
  };

  const result = useQuery({
    queryKey: [...key, merged],
    queryFn: () => fetcher(merged),
    refetchInterval: REFETCH_MS,
    staleTime: 15_000,
    ...options,
  });

  useEffect(() => {
    if (result.data) {
      registerMeta({
        generated_at: result.data.generated_at,
        data_range: result.data.data_range,
        git_commit: result.data.git_commit,
      });
    }
  }, [result.data, registerMeta]);

  return result;
}
