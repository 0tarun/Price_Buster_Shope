import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import CloudImage from '@/components/ui/CloudImage';
import { getProducts } from '@/services/catalogApi';
import '@/features/home/components/ActivityBanner.css';

const ActivityBanner = () => {
  const query = useQuery({
    queryKey: ['catalog', 'products'],
    queryFn: getProducts,
    staleTime: 5 * 60 * 1000,
  });
  const product = query.data?.[0];

  if (query.isError) {
    return <p className="activity-banner__error" role="status">Product update could not be loaded: {query.error.message}</p>;
  }
  if (!product) return null;

  return (
    <section className="activity-banner">
      <CloudImage
        publicId={product.imageAsset || product.imagePublicId || product.image}
        alt={product.name}
        className="activity-banner__thumb"
        imageClassName="activity-banner__thumb"
        aspectRatio="1 / 1"
      />
      <div className="activity-banner__text">
        <div className="activity-banner__label">JUST ADDED TO THE SHOP</div>
        <div className="activity-banner__message">{product.name}</div>
      </div>
      <Link to={`/product/${product.id}`} className="activity-banner__link">
        <span>Discover this product</span>
        <ArrowRight size="0.75rem" strokeWidth={2} />
      </Link>
    </section>
  );
};

export default ActivityBanner;
