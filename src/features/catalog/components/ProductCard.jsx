import { memo, useState } from 'react';
import { Heart, Plus, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import CloudImage from '@/components/ui/CloudImage';
import { useCart } from '@/features/cart/context/useCart';
import styles from './ProductCard.module.css';

const formatPrice = (value) => `৳ ${Number(value || 0).toLocaleString('en-BD')}`;

/**
 * @param {{product:object,variant?:'default'|'wishlist',isWishlisted?:boolean,onToggleWishlist?:(product:object)=>void,onRemoveFromWishlist?:()=>void,wishlistBusy?:boolean}} props
 */
function ProductCard({
  product,
  variant = 'default',
  onRemoveFromWishlist,
  isWishlisted = false,
  onToggleWishlist,
  wishlistBusy = false,
}) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const isWishlist = variant === 'wishlist';
  const productPath = product.slug || product.id;

  const handleAdd = () => {
    addToCart(product, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);
  };

  return (
    <article className={`${styles.card} ${isWishlist ? styles.wishlist : ''}`}>
      <div className={styles.media}>
        <Link to={`/product/${productPath}`} className={styles.imageLink} aria-label={`View ${product.name}`}>
          {!isWishlist && Number(product.badge) > 0 ? <span className={styles.badge}>−{product.badge}%</span> : null}
          <CloudImage
            publicId={product.imageAsset || product.image || product.imagePublicId}
            alt={product.thumbnailAlt || product.name}
            className={styles.imageFrame}
            imageClassName={styles.image}
            sizes="(max-width: 40rem) 100vw, (max-width: 64rem) 50vw, 25vw"
            aspectRatio="4 / 3"
          />
        </Link>
        <button
          type="button"
          className={`${styles.heart} ${isWishlisted ? styles.heartActive : ''}`}
          onClick={isWishlist ? onRemoveFromWishlist : () => onToggleWishlist?.(product)}
          disabled={wishlistBusy}
          aria-label={isWishlist ? `Remove ${product.name} from saved items` : `${isWishlisted ? 'Remove' : 'Save'} ${product.name} ${isWishlisted ? 'from' : 'for'} later`}
          aria-pressed={isWishlist || isWishlisted}
        >
          <Heart size="1.125rem" strokeWidth={1.8} fill={isWishlist || isWishlisted ? 'currentColor' : 'none'} />
        </button>
      </div>

      {!isWishlist ? (
        <div className={styles.rating}>
          <Star size="0.625rem" strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
          <span>{product.rating || 0} ({product.reviewCount ?? product.reviews?.length ?? 0})</span>
        </div>
      ) : null}

      <Link to={`/product/${productPath}`} className={styles.name}>{product.name}</Link>
      <div className={styles.priceRow}>
        <span className={styles.price}>{formatPrice(product.current ?? product.price)}</span>
        {!isWishlist ? <span className={styles.oldPrice}>{formatPrice(product.old ?? product.oldPrice)}</span> : null}
      </div>
      <button
        type="button"
        className={`${styles.addButton} ${added ? styles.added : ''}`}
        onClick={handleAdd}
      >
        <Plus size="0.75rem" strokeWidth={2} aria-hidden="true" />
        <span>{added ? 'Added ✓' : 'Add to bag'}</span>
      </button>
    </article>
  );
}

export default memo(ProductCard);
