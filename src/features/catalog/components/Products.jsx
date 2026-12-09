import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import { useProductListing } from '@/features/catalog/hooks/useProductListing';
import { useWishlist } from '@/features/catalog/hooks/useWishlist';
import ProductCard from './ProductCard';
import '@/features/catalog/components/Products.css';

const Products = () => {
  const { data, isPending, isError, error, refetch } = useProductListing({
    filters: { brands: [], minPrice: null, maxPrice: null, rating: null, offers: [], sort: 'recommended', page: 1 },
  });
  const wishlist = useWishlist();

  return (
    <section className="products">
      <div className="products__header">
        <h2>Your next favourite is here.</h2>
        <Link to="/sale" className="products__link">
          <span>Shop all finds</span>
          <ArrowRight size="0.75rem" strokeWidth={2} />
        </Link>
      </div>

      {isPending ? <Skeleton count={4} /> : null}
      {isError ? <EmptyState title="Products could not be loaded" description={error.message} actionLabel="Try again" onAction={refetch} /> : null}
      {!isPending && !isError && data?.products?.length ? (
        <div className="products__grid">
          {data.products.slice(0, 4).map((product) => (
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
        <EmptyState title="No products have been added yet" />
      ) : null}
    </section>
  );
};

export default Products;
