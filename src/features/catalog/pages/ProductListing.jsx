import { useCallback, useMemo, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import Breadcrumb from '@/components/ui/Breadcrumb';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import Skeleton from '@/components/ui/Skeleton';
import FilterChips from '@/features/catalog/components/FilterChips';
import ListingFilters from '@/features/catalog/components/ListingFilters';
import ProductCard from '@/features/catalog/components/ProductCard';
import { useListingParams } from '@/features/catalog/hooks/useListingParams';
import { useProductListing } from '@/features/catalog/hooks/useProductListing';
import { useWishlist } from '@/features/catalog/hooks/useWishlist';
import styles from './ProductListing.module.css';

const sortOptions = [
  ['recommended', 'Recommended'],
  ['price-asc', 'Price low to high'],
  ['price-desc', 'Price high to low'],
  ['newest', 'Newest'],
  ['rating', 'Top rated'],
];

/**
 * @param {{category?:object,trail?:Array<object>,searchMode?:boolean}} props
 */
function ProductListing({ category = null, trail = [], searchMode = false }) {
  const [searchParams] = useSearchParams();
  const searchQuery = searchMode ? (searchParams.get('q') || '').trim() : '';
  const { filters, updateFilters, setFilter, clearFilters } = useListingParams();
  const { data, isPending, isFetching, isError, error, refetch } = useProductListing({
    categoryPath: category?.path,
    searchQuery,
    filters,
  });
  const wishlist = useWishlist();
  const listRef = useRef(null);
  const breadcrumbItems = useMemo(() => [
    { label: 'Home', href: '/' },
    ...(trail.length
      ? trail.map((item, index) => ({
        label: item.name,
        href: index < trail.length - 1 ? `/c/${item.path}` : undefined,
      }))
      : [{ label: 'Search', href: '/search' }]),
  ], [trail]);
  const productCount = data?.total ?? 0;
  const facets = data?.facets || {
    categories: [],
    brands: [],
    price: { min: 0, max: 0 },
    ratings: [{ rating: 4, count: 0 }, { rating: 3, count: 0 }],
    offers: [],
  };
  const clear = useCallback(() => clearFilters(), [clearFilters]);

  const changePage = (page) => {
    setFilter('page', page);
    listRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div className={styles.page}>
      <Breadcrumb items={breadcrumbItems} />
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>{searchMode ? 'Search' : 'Shop by category'}</span>
          <h1>{searchMode ? (searchQuery ? `Results for “${searchQuery}”` : 'Search the shop') : category?.name}</h1>
          {!searchMode && category?.description ? <p>{category.description}</p> : null}
          <p className={styles.count}>{searchMode ? 'Search results' : category?.name} · {productCount} products</p>
        </div>
        <label className={styles.sort}>
          <span>Sort by</span>
          <select value={filters.sort} onChange={(event) => setFilter('sort', event.target.value)}>
            {sortOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
      </header>

      <div className={styles.layout}>
        <div className={styles.desktopFilters}>
          <ListingFilters
            category={category}
            trail={trail}
            facets={facets}
            filters={filters}
            updateFilters={updateFilters}
            onClear={clear}
          />
        </div>
        <section className={styles.results} ref={listRef} aria-labelledby="listing-title">
          <h2 className={styles.srOnly} id="listing-title">{category?.name || 'Search results'}</h2>
          <div className={styles.resultMeta} aria-live="polite" aria-busy={isFetching}>
            <span>{productCount} products</span>
            {isFetching ? <span>Updating results…</span> : null}
          </div>
          <FilterChips filters={filters} brands={facets.brands} updateFilters={updateFilters} onClear={clear} />

          {isPending ? <Skeleton count={12} /> : null}
          {isError ? (
            <EmptyState
              title="Products could not be loaded"
              description={error.message}
              actionLabel="Try again"
              onAction={refetch}
            />
          ) : null}
          {!isPending && !isError && data?.products?.length ? (
            <div className={styles.grid}>
              {data.products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={wishlist.ids.includes(product.id)}
                  wishlistBusy={wishlist.isBusy(product.id)}
                  onToggleWishlist={wishlist.toggle}
                />
              ))}
            </div>
          ) : null}
          {!isPending && !isError && !data?.products?.length ? (
            <EmptyState
              title="No finds match these filters"
              description="Try adjusting your filters to see more products."
              actionLabel="Clear filters"
              onAction={clear}
            />
          ) : null}
          <Pagination page={data?.page || filters.page} totalPages={data?.totalPages || 0} onChange={changePage} />
        </section>
      </div>

      <aside className={styles.reassurance}>
        <ShieldCheck size="1.25rem" aria-hidden="true" />
        <p>Every find, a little peace of mind.</p>
      </aside>
    </div>
  );
}

export default ProductListing;
