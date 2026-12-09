import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getCategoryTree } from '@/services/catalogApi';

export const categoryTreeKey = ['catalog', 'categories'];

export function useCategoryTree() {
  return useQuery({
    queryKey: categoryTreeKey,
    queryFn: ({ signal }) => getCategoryTree({ signal }),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
}

export function usePrefetchCategoryTree() {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.prefetchQuery({
      queryKey: categoryTreeKey,
      queryFn: ({ signal }) => getCategoryTree({ signal }),
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
    }), [queryClient]);
}
