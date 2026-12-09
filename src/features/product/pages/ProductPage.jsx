import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Gallery } from '@/features/product/components/Gallery';
import { ProductDetailsTable } from '@/features/product/components/ProductDetailsTable';
import { ProductInfo } from '@/features/product/components/ProductInfo';
import { RelatedProducts } from '@/features/product/components/RelatedProducts';
import { ReviewsSection } from '@/features/product/components/ReviewsSection';
import { useCart } from '@/features/cart/context/useCart';
import { useResolvedCategory } from '@/features/catalog/hooks/useResolvedCategory';
import { getProduct, getRelatedProducts, getReviews, submitReview } from '@/services/productApi';
import '@/features/product/product.css';

function getSavedProductIds() {
  try {
    const saved = JSON.parse(window.localStorage.getItem('price-buster-wishlist') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, showToast } = useCart();
  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loadedProductId, setLoadedProductId] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState('');
  const [wishlistOverride, setWishlistOverride] = useState(null);
  const categoryQuery = useResolvedCategory(product?.categoryPath || product?.category || '');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [id]);

  useEffect(() => {
    let active = true;

    async function loadProduct() {
      try {
        const productItem = await getProduct(id);
        if (!active) return;

        setProduct(productItem);
        setSelectedSize(productItem.sizes?.[0] || '');
        setQuantity(1);

        const [related, nextReviews] = await Promise.all([
          getRelatedProducts(productItem.id),
          getReviews(productItem.id),
        ]);

        if (!active) return;
        setRelatedProducts(related);
        setReviews(nextReviews);
      } catch (fetchError) {
        if (active) {
          setProduct(null);
          setLoadError({ id, message: fetchError.message || 'We could not load this product.' });
        }
      } finally {
        if (active) setLoadedProductId(id);
      }
    }

    loadProduct();

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!product) return;

    document.title = `${product.name} · Price Buster Shop`;
    const metaDescription = document.querySelector('meta[name="description"]');
    const originalContent = metaDescription?.getAttribute('content') || '';
    const content = product.shortDescription || product.description || product.name;

    if (metaDescription) {
      metaDescription.setAttribute('content', content);
    } else {
      const tag = document.createElement('meta');
      tag.name = 'description';
      tag.content = content;
      document.head.appendChild(tag);
    }

    return () => {
      // Restore original meta description on unmount
      const meta = document.querySelector('meta[name="description"]');
      if (meta && originalContent) {
        meta.setAttribute('content', originalContent);
      }
    };
  }, [product]);
  const isWishlisted = product && wishlistOverride?.id === product.id
    ? wishlistOverride.value
    : Boolean(product && getSavedProductIds().includes(product.id));

  const schema = useMemo(() => {
    if (!product) return null;

    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      image: product.images || [product.image],
      description: product.shortDescription || product.description,
      sku: product.id,
      brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'BDT',
        price: Number(product.price || product.current || 0),
        availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
      aggregateRating: product.reviewCount ? {
        '@type': 'AggregateRating',
        ratingValue: Number(product.rating || 0),
        reviewCount: Number(product.reviewCount || reviews.length || 0),
      } : undefined,
    };
  }, [product, reviews.length]);

  const handleAddToBag = () => {
    if (!product) return;
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    if (!product) return;
    addToCart(product, quantity);
    navigate('/cart');
  };

  const handleToggleWishlist = () => {
    if (!product) return;
    const saved = getSavedProductIds();
    const next = isWishlisted ? saved.filter((savedId) => savedId !== product.id) : [...saved, product.id];

    try {
      window.localStorage.setItem('price-buster-wishlist', JSON.stringify(next));
      setWishlistOverride({ id: product.id, value: !isWishlisted });
    } catch (error) {
      showToast(error.message || 'This item could not be saved.');
    }
  };

  const handleReviewSubmit = async (payload) => {
    if (!product) return;

    const nextReviews = await submitReview(product.id, payload);
    setReviews(nextReviews);
    showToast('Review added', 1600);
  };

  const pageLoading = loadedProductId !== id;
  const pageError = loadError?.id === id ? loadError.message : '';

  if (pageLoading) {
    return (
      <section className="product-page product-page--loading" aria-live="polite">
        <div className="product-page__skeleton product-page__skeleton--breadcrumb" />
        <div className="product-page__skeleton-layout">
          <div className="product-page__skeleton product-page__skeleton--gallery" />
          <div className="product-page__skeleton product-page__skeleton--details" />
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="product-page product-page--not-found">
        <div className="product-not-found">
          <span className="eyebrow">Product</span>
          <h1>We couldn’t find that item.</h1>
          <p>{pageError || 'The product you’re looking for may have moved, sold out or never existed.'}</p>
          <Link to="/" className="primary-button">Back to shop</Link>
        </div>
      </section>
    );
  }

  const highlightA = product.highlights?.[0] || {
    title: 'Product details',
    text: product.shortDescription || product.description || '',
  };
  const highlightB = product.highlights?.[1];
  const categoryTrail = categoryQuery.data?.trail || [];

  return (
    <div className="product-page">
      {schema ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      ) : null}

      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        {categoryTrail.map((item) => (
          <span className="product-breadcrumb__item" key={item.id}>
            <span aria-hidden="true">/</span>
            <Link to={`/c/${item.path}`}>{item.name}</Link>
          </span>
        ))}
        {!categoryTrail.length && product.categoryLabel ? (
          <span className="product-breadcrumb__item">
            <span aria-hidden="true">/</span>
            <Link to={`/c/${product.categoryPath || product.category}`}>{product.categoryLabel}</Link>
          </span>
        ) : null}
        <span>/</span>
        <span>{product.name}</span>
      </nav>

      <section className="product-layout">
        <Gallery product={product} />

        <ProductInfo
          product={product}
          quantity={quantity}
          selectedSize={selectedSize}
          onQuantityChange={setQuantity}
          onSizeChange={setSelectedSize}
          onAddToBag={handleAddToBag}
          onBuyNow={handleBuyNow}
          isWishlisted={isWishlisted}
          onToggleWishlist={handleToggleWishlist}
          onSaveForLater={handleToggleWishlist}
        />
      </section>

      <section className="product-ritual">
        <div className="product-ritual__content">
          <div className="product-ritual__intro">
            <h2>A better wash-day ritual.</h2>
            <p>
              Thoughtful care for softer strands, calmer routines and a little more ease in the everyday. This formula is designed to feel gentle, fresh and beautifully effective.
            </p>
          </div>

          <div className="product-ritual__blocks">
            <div className="product-ritual__block">
              <h3>{highlightA.title}</h3>
              <p>{highlightA.text}</p>
            </div>

            {highlightB || product.howToUse?.length ? (
              <div className="product-ritual__block">
                <h3>{highlightB?.title || 'How to use'}</h3>
                {product.howToUse?.length ? (
                  <ul>{product.howToUse.map((step) => <li key={step}>{step}</li>)}</ul>
                ) : <p>{highlightB.text}</p>}
              </div>
            ) : null}
          </div>
        </div>

        <div className="product-ritual__aside">
          <h3>The details</h3>
          <ProductDetailsTable details={product.details} />
          <Link to="/blog" className="product-ritual__story-link">
            Read the full product story
            <ArrowRight size="0.875rem" strokeWidth={2} />
          </Link>
        </div>
      </section>

      <ReviewsSection reviews={reviews} productName={product.name} onSubmitReview={handleReviewSubmit} />

      <RelatedProducts products={relatedProducts} />

      <div className="product-page__floating-bar">
        <div className="product-page__floating-price">
          <span>From</span>
          <strong>{Number(product.price || product.current || 0).toLocaleString('en-BD', { style: 'currency', currency: 'BDT', maximumFractionDigits: 0 })}</strong>
        </div>
        <button type="button" className="product-page__floating-button" onClick={handleAddToBag}>
          <Sparkles size="0.875rem" strokeWidth={2} />
          Add to bag
        </button>
      </div>
    </div>
  );
}

export default ProductPage;
