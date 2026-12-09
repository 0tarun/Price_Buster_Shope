import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getSearchSuggestions } from '@/services/catalogApi';

export function useSearchSuggestions(query) {
  const [debouncedQuery, setDebouncedQuery] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  return useQuery({
    queryKey: ['catalog', 'search-suggestions', debouncedQuery],
    queryFn: ({ signal }) => getSearchSuggestions(debouncedQuery, { signal }),
    enabled: debouncedQuery.length >= 2,
    staleTime: 30_000,
  });
}
