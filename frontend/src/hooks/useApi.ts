import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../api/client';
import toast from 'react-hot-toast';

export function useList<T>(key: string[], path: string, enabled = true) {
  return useQuery({
    queryKey: key,
    queryFn: () => api<{ items: T[] } | { items: T[]; total: number }>(path),
    enabled,
  });
}

export function useMutationApi(
  invalidateKeys: string[][],
  successMsg?: string,
) {
  const qc = useQueryClient();
  return {
    onSuccess: () => {
      invalidateKeys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
      if (successMsg) toast.success(successMsg);
    },
    onError: (e: unknown) => {
      toast.error(e instanceof ApiError ? e.message : 'Thao tác thất bại');
    },
  };
}

export { api, useMutation, useQuery, useQueryClient };
