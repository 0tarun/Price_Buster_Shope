import { useQuery } from '@tanstack/react-query';
import { resolveCategory } from '@/services/catalogApi';

export function useResolvedCategory(path) {
  return useQuery({
    queryKey: ['catalog', 'category', path],
    queryFn: ({ signal }) => resolveCategory(path, { signal }),
    enabled: Boolean(path),
    retry: false,
  });
}
