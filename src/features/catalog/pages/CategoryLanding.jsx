import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Breadcrumb from '@/components/ui/Breadcrumb';
import CloudImage from '@/components/ui/CloudImage';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import CategoryLink from '@/features/catalog/components/CategoryLink';
import ProductCard from '@/features/catalog/components/ProductCard';
import { useWishlist } from '@/features/catalog/hooks/useWishlist';
import { getPopularProducts } from '@/services/catalogApi';
import styles from './CategoryLanding.module.css';

/**
 * @param {{category:object,trail:Array<object>}} props
 */
function CategoryLanding({ category, trail }) {
  const popularQuery = useQuery({
    queryKey: ['catalog', 'popular-products', category.id],
    queryFn: ({ signal }) => getPopularProducts(category.id, { signal }),
  });
  const wishlist = useWishlist();
  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    ...trail.map((item, index) => ({
      label: item.name,
      href: index < trail.length - 1 ? `/c/${item.path}` : undefined,
    })),
  ];
  const children = category.children || [];
  const columns = Math.min(4, Math.max(1, children.length));

  return (
    <div className={styles.page}>
      <Breadcrumb items={breadcrumbItems} />
      <section className={styles.hero}>
        {category.hero?.publicId ? (
          <CloudImage
            publicId={category.hero}
            alt={category.hero?.alt || category.name}
            className={styles.heroImage}
            imageClassName={styles.heroPhoto}
            aspectRatio="auto"
            priority
          />
        ) : null}
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>The Beauty Edit</span>
          <h1>{category.name}</h1>
          {category.subtitle || category.description ? (
            <p>{category.subtitle || category.description}</p>
          ) : null}
          <Link to={`/c/${category.path}?view=products`} className={styles.primaryAction}>
            Shop all {category.name}
            <ChevronRight size="1rem" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {children.length ? (
        <section className={styles.categorySection} aria-labelledby="category-children-title">
          <div className={styles.sectionHeading}>
            <span className={styles.eyebrow}>Explore the collection</span>
            <h2 id="category-children-title">Find your {category.name} ritual</h2>
          </div>
          <div className={styles.categoryGrid} style={{ '--child-count': columns }}>
            {children.map((child, index) => (
              <CategoryLink to={`/c/${child.path}`} className={styles.categoryCard} key={child.id}>
                <div className={styles.categoryMedia}>
                  {child.image?.publicId ? (
                    <CloudImage
                      publicId={child.image}
                      alt={child.image?.alt || child.name}
                      className={styles.categoryImage}
                      imageClassName={styles.categoryPhoto}
                      aspectRatio="4 / 5"
                    />
                  ) : (
                    <div className={styles.categoryPlaceholder} aria-hidden="true" />
                  )}
                  <span className={styles.categoryNumber}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className={styles.categoryCopy}>
                  <span className={styles.categoryName}>{child.name}</span>
                  <span className={styles.explore}>Explore <ChevronRight size="0.875rem" aria-hidden="true" /></span>
                </div>
              </CategoryLink>
            ))}
          </div>
        </section>
      ) : null}

      <section className={styles.popularSection} aria-labelledby="popular-products-title">
        <div className={styles.sectionHeading}>
          <span className={styles.eyebrow}>Popular in {category.name}</span>
          <h2 id="popular-products-title">{category.name} favourites, for a reason</h2>
        </div>
        {popularQuery.isPending ? <Skeleton count={4} /> : null}
        {popularQuery.isError ? (
          <EmptyState
            title="Popular products could not be loaded"
            description={popularQuery.error.message}
            actionLabel="Try again"
            onAction={() => popularQuery.refetch()}
          />
        ) : null}
        {!popularQuery.isPending && !popularQuery.isError && popularQuery.data?.length ? (
          <div className={styles.productGrid}>
            {popularQuery.data.map((product) => (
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
        {!popularQuery.isPending && !popularQuery.isError && !popularQuery.data?.length ? (
          <EmptyState title="No products have been added to this category yet" />
        ) : null}
      </section>
    </div>
  );
}

export default CategoryLanding;
