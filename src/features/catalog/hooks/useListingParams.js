import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SORTS = new Set(['recommended', 'price-asc', 'price-desc', 'newest', 'rating']);
const OFFERS = new Set(['discount', 'free-delivery', 'in-stock']);
const FILTER_KEYS = ['brand', 'minPrice', 'maxPrice', 'rating', 'offers', 'sort', 'page'];

function numberParam(value) {
  if (!value || value.length > 12) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function parseListingParams(searchParams) {
  const brands = [...new Set((searchParams.get('brand') || '').split(',').filter((brand) => SLUG.test(brand)))];
  const offers = [...new Set((searchParams.get('offers') || '').split(',').filter((offer) => OFFERS.has(offer)))];
  const minPrice = numberParam(searchParams.get('minPrice'));
  const maxPrice = numberParam(searchParams.get('maxPrice'));
  const ratingValue = Number(searchParams.get('rating'));
  const pageValue = Number(searchParams.get('page'));

  return {
    brands,
    minPrice: minPrice !== null && maxPrice !== null && minPrice > maxPrice ? null : minPrice,
    maxPrice: minPrice !== null && maxPrice !== null && minPrice > maxPrice ? null : maxPrice,
    rating: [3, 4].includes(ratingValue) ? ratingValue : null,
    offers,
    sort: SORTS.has(searchParams.get('sort')) ? searchParams.get('sort') : 'recommended',
    page: Number.isInteger(pageValue) && pageValue > 0 ? Math.min(pageValue, 100000) : 1,
  };
}

function serializeValue(value) {
  return Array.isArray(value) ? value.join(',') : String(value);
}

export function useListingParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = useMemo(() => parseListingParams(searchParams), [searchParams]);

  const updateFilters = useCallback((changes) => {
    const entries = Object.entries(changes).filter(([key]) => FILTER_KEYS.includes(key));
    if (!entries.length) return;
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (!Object.hasOwn(changes, 'page')) next.delete('page');
      entries.forEach(([key, value]) => {
        if (value === null || value === '' || (Array.isArray(value) && !value.length)) next.delete(key);
        else next.set(key, serializeValue(value));
      });
      return next;
    }, { preventScrollReset: true });
  }, [setSearchParams]);

  const setFilter = useCallback((key, value) => updateFilters({ [key]: value }), [updateFilters]);

  const clearFilters = useCallback(() => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      FILTER_KEYS.forEach((key) => next.delete(key));
      return next;
    }, { preventScrollReset: true });
  }, [setSearchParams]);

  return { filters, searchParams, setFilter, updateFilters, clearFilters };
}
