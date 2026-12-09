import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getProductListing, searchCatalog } from '@/services/catalogApi';

export function useProductListing({ categoryPath = '', searchQuery = '', filters }) {
  const params = {
    brand: filters.brands,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    rating: filters.rating,
    offers: filters.offers,
    sort: filters.sort,
    page: filters.page,
    category: categoryPath || undefined,
    q: searchQuery || undefined,
  };
  return useQuery({
    queryKey: ['catalog', 'listing', params],
    queryFn: ({ signal }) => (
      searchQuery
        ? searchCatalog(params, { signal })
        : getProductListing(params, { signal })
    ),
    placeholderData: keepPreviousData,
  });
}
