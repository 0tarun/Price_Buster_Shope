import { useEffect, useState } from 'react';
import CategoryLink from './CategoryLink';
import styles from './ListingFilters.module.css';

const offerLabels = {
  discount: 'On discount',
  'free-delivery': 'Free delivery',
  'in-stock': 'In stock',
};

const formatPrice = (value) => `৳ ${Number(value || 0).toLocaleString('en-BD')}`;

/**
 * @param {{category:object,trail:Array<object>,facets:object,filters:object,updateFilters:(changes:object)=>void,onClear:()=>void}} props
 */
function ListingFilters({ category, trail, facets, filters, updateFilters, onClear, idPrefix = 'desktop' }) {
  const priceKey = `${facets.price.min}:${facets.price.max}:${filters.minPrice ?? ''}:${filters.maxPrice ?? ''}`;
  const [localPrices, setLocalPrices] = useState({ key: '', minimum: null, maximum: null });
  const minimum = localPrices.key === priceKey
    ? localPrices.minimum
    : filters.minPrice ?? facets.price.min;
  const maximum = localPrices.key === priceKey
    ? localPrices.maximum
    : filters.maxPrice ?? facets.price.max;
  const maxRange = Math.max(facets.price.max, facets.price.min + 1);
  const categoryChoices = facets.categories || [];

  useEffect(() => {
    const nextMinimum = minimum > facets.price.min ? minimum : null;
    const nextMaximum = maximum < facets.price.max ? maximum : null;
    if (nextMinimum === filters.minPrice && nextMaximum === filters.maxPrice) return undefined;
    const timer = window.setTimeout(() => {
      updateFilters({
        minPrice: nextMinimum,
        maxPrice: nextMaximum,
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [minimum, maximum, facets.price.min, facets.price.max, filters.minPrice, filters.maxPrice, updateFilters]);

  const toggleBrand = (slug) => {
    const next = filters.brands.includes(slug)
      ? filters.brands.filter((item) => item !== slug)
      : [...filters.brands, slug];
    updateFilters({ brand: next });
  };
  const setMinimum = (value) => setLocalPrices({ key: priceKey, minimum: value, maximum });
  const setMaximum = (value) => setLocalPrices({ key: priceKey, minimum, maximum: value });

  const parent = category
    ? category.level === 3 ? trail[trail.length - 2] : category
    : null;
  const categories = parent
    ? [parent, ...categoryChoices.filter((item) => item.path !== parent.path)]
    : categoryChoices;

  return (
    <aside className={styles.filters} aria-label="Product filters">
      <div className={styles.heading}>
        <h2>Refine your finds</h2>
        <button type="button" onClick={onClear}>Clear all</button>
      </div>
      {categories.length ? <fieldset className={styles.group}>
        <legend>Category</legend>
        {categories.map((item) => (
          <CategoryLink
            key={item.id}
            to={`/c/${item.path}?view=products`}
            className={item.path === category?.path ? styles.selectedCategory : styles.categoryLink}
            aria-current={item.path === category?.path ? 'page' : undefined}
          >
            <span>{item.name}</span><span>{item.count ?? ''}</span>
          </CategoryLink>
        ))}
      </fieldset> : null}
      <fieldset className={styles.group}>
        <legend>Price range</legend>
        <div className={styles.priceLabels}>
          <span>{formatPrice(minimum)}</span><span>{formatPrice(maximum)}</span>
        </div>
        <label className={styles.srOnly} htmlFor={`catalog-min-range-${idPrefix}`}>Minimum price</label>
        <input
          id={`catalog-min-range-${idPrefix}`}
          type="range"
          min={facets.price.min}
          max={Math.min(maximum, maxRange)}
          value={Math.min(minimum, maxRange)}
          onChange={(event) => setMinimum(Math.min(Number(event.target.value), maximum))}
        />
        <label className={styles.srOnly} htmlFor={`catalog-max-range-${idPrefix}`}>Maximum price</label>
        <input
          id={`catalog-max-range-${idPrefix}`}
          type="range"
          min={Math.max(minimum, facets.price.min)}
          max={maxRange}
          value={Math.max(maximum, facets.price.min)}
          onChange={(event) => setMaximum(Math.max(Number(event.target.value), minimum))}
        />
        <div className={styles.priceInputs}>
          <label>Min<input type="number" min={facets.price.min} max={maximum} value={minimum} onChange={(event) => setMinimum(Number(event.target.value))} /></label>
          <label>Max<input type="number" min={minimum} max={maxRange} value={maximum} onChange={(event) => setMaximum(Number(event.target.value))} /></label>
        </div>
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Brand</legend>
        {facets.brands.map((brand) => (
          <label className={styles.option} key={brand.id}>
            <input type="checkbox" checked={filters.brands.includes(brand.slug)} onChange={() => toggleBrand(brand.slug)} />
            <span>{brand.name}</span><span className={styles.count}>{brand.count}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Customer rating</legend>
        {(facets.ratings || []).map((item) => (
          <label className={styles.option} key={item.rating}>
            <input
              type="radio"
              name="customer-rating"
              checked={filters.rating === item.rating}
              onChange={() => updateFilters({ rating: filters.rating === item.rating ? null : item.rating })}
            />
            <span>{item.rating} and up</span><span className={styles.count}>{item.count}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className={styles.group}>
        <legend>Offers</legend>
        {(facets.offers || []).map((item) => (
          <label className={styles.option} key={item.value}>
            <input
              type="checkbox"
              checked={filters.offers.includes(item.value)}
              onChange={() => {
                const offers = filters.offers.includes(item.value)
                  ? filters.offers.filter((offer) => offer !== item.value)
                  : [...filters.offers, item.value];
                updateFilters({ offers });
              }}
            />
            <span>{offerLabels[item.value] || item.value}</span><span className={styles.count}>{item.count}</span>
          </label>
        ))}
      </fieldset>
    </aside>
  );
}

export default ListingFilters;
