import { lazy, Suspense, useMemo } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import CategoryNotFound from '@/features/catalog/components/CategoryNotFound';
import { useCategoryTree } from '@/features/catalog/hooks/useCategoryTree';
import { useCategorySeo } from '@/features/catalog/hooks/useCategorySeo';
import { useResolvedCategory } from '@/features/catalog/hooks/useResolvedCategory';
import styles from './CategoryPage.module.css';

const CategoryLanding = lazy(() => import('./CategoryLanding'));
const ProductListing = lazy(() => import('./ProductListing'));
const PATH_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){0,2}$/;

function CategoryPage() {
  const { pathname, search } = useLocation();
  const rawPath = pathname.replace(/^\/c\/?/, '');
  let categoryPath = '';
  try {
    categoryPath = decodeURIComponent(rawPath).toLowerCase();
  } catch {
    categoryPath = '';
  }
  const validPath = PATH_PATTERN.test(categoryPath);
  const categoryQuery = useResolvedCategory(validPath ? categoryPath : '');
  const treeQuery = useCategoryTree();
  const isProductsView = useMemo(
    () => new URLSearchParams(search).get('view') === 'products',
    [search],
  );
  const category = categoryQuery.data?.category || null;
  const trail = categoryQuery.data?.trail || null;
  useCategorySeo({ category, trail });

  if (categoryQuery.isPending || treeQuery.isPending) {
    return <div className={styles.loading}><Skeleton count={4} variant="category" /></div>;
  }
  if (categoryQuery.isError && categoryQuery.error.status !== 404) {
    return (
      <div className={styles.loading}>
        <EmptyState
          title="Categories could not be loaded"
          description={categoryQuery.error.message}
          actionLabel="Try again"
          onAction={() => categoryQuery.refetch()}
        />
      </div>
    );
  }
  if (!validPath || categoryQuery.isError || !category || !trail) {
    return <CategoryNotFound categories={treeQuery.data?.tree || []} />;
  }
  if (category.path !== categoryPath || rawPath !== categoryPath) {
    return <Navigate to={`/c/${category.path}${search}`} replace />;
  }

  const pageProps = { category, trail };
  const Page = category.children?.length && !isProductsView ? CategoryLanding : ProductListing;
  return <Suspense fallback={<div className={styles.loading}><Skeleton count={8} /></div>}><Page {...pageProps} /></Suspense>;
}

export default CategoryPage;
