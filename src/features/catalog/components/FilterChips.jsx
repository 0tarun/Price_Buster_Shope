import styles from './FilterChips.module.css';

const offerNames = {
  discount: 'On discount',
  'free-delivery': 'Free delivery',
  'in-stock': 'In stock',
};

/**
 * @param {{filters:object,brands:Array<object>,updateFilters:(changes:object)=>void,onClear:()=>void}} props
 */
function FilterChips({ filters, brands, updateFilters, onClear }) {
  const chips = [
    ...filters.brands.map((slug) => ({
      key: `brand-${slug}`,
      label: brands.find((brand) => brand.slug === slug)?.name || slug,
      remove: () => updateFilters({ brand: filters.brands.filter((item) => item !== slug) }),
    })),
    ...(filters.minPrice !== null ? [{ key: 'minPrice', label: `From ৳ ${filters.minPrice}`, remove: () => updateFilters({ minPrice: null }) }] : []),
    ...(filters.maxPrice !== null ? [{ key: 'maxPrice', label: `Up to ৳ ${filters.maxPrice}`, remove: () => updateFilters({ maxPrice: null }) }] : []),
    ...(filters.rating ? [{ key: 'rating', label: `${filters.rating} and up`, remove: () => updateFilters({ rating: null }) }] : []),
    ...filters.offers.map((offer) => ({
      key: `offer-${offer}`,
      label: offerNames[offer] || offer,
      remove: () => updateFilters({ offers: filters.offers.filter((item) => item !== offer) }),
    })),
  ];

  if (!chips.length) return null;
  return (
    <div className={styles.chips} aria-label="Active filters">
      {chips.map((chip) => (
        <button type="button" key={chip.key} onClick={chip.remove}>
          {chip.label}<span aria-hidden="true"> ×</span>
        </button>
      ))}
      <button type="button" className={styles.clear} onClick={onClear}>Clear all</button>
    </div>
  );
}

export default FilterChips;
