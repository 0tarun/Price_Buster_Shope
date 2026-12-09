import { lazy, Suspense } from 'react';
import Skeleton from '@/components/ui/Skeleton';

const ProductListing = lazy(() => import('./ProductListing'));

function SearchPage() {
  return (
    <Suspense fallback={<Skeleton count={8} />}>
      <ProductListing searchMode />
    </Suspense>
  );
}

export default SearchPage;
