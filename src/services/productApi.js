import { fetchJson } from '@/lib/apiClient';
import catalogCache from '@/lib/catalogCache';
import { catalogApiV1Url, getProducts } from '@/services/catalogApi';

export async function getProduct(id) {
  const cacheKey = `product:${id}`;
  if (catalogCache.has(cacheKey)) return catalogCache.get(cacheKey);

  const normalizedId = String(id || '').trim().toLowerCase();
  const products = await getProducts();
  let product = products.find(
    (item) =>
      item.id === id ||
      item.slug === id ||
      item.mongoId === id ||
      item._id === id ||
      item.slug?.toLowerCase() === normalizedId ||
      item.id?.toLowerCase() === normalizedId,
  );

  if (!product) {
    try {
      product = await fetchJson(`${catalogApiV1Url}/products/${encodeURIComponent(id)}`);
    } catch {
      // ignore and throw standard not found below
    }
  }

  if (!product) throw new Error('Product not found');
  catalogCache.set(cacheKey, product);
  return product;
}

export async function getRelatedProducts(id) {
  const product = await getProduct(id);
  const cacheKey = `related:${product.id}`;
  if (catalogCache.has(cacheKey)) return catalogCache.get(cacheKey);

  const allProducts = await getProducts();
  const related = allProducts.filter((item) =>
    product.relatedIds?.includes(item.id) || (product.category && item.category === product.category && item.id !== product.id),
  ).slice(0, 3);
  const result = related.length ? related : allProducts.filter((item) => item.id !== product.id).slice(0, 3);
  catalogCache.set(cacheKey, result);
  return result;
}

export async function getReviews(id) {
  const product = await getProduct(id);
  const cacheKey = `reviews:${product.id}`;
  if (catalogCache.has(cacheKey)) return catalogCache.get(cacheKey);

  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  catalogCache.set(cacheKey, reviews);
  return reviews;
}

export async function submitReview(id, review) {
  const product = await getProduct(id);
  const nextReview = {
    name: review.name || 'Anonymous',
    title: review.title || 'Verified buyer',
    text: review.text || review.comment || '',
    rating: Number(review.rating) || 5,
    date: 'Just now',
  };
  const reviews = Array.isArray(product.reviews) ? [...product.reviews, nextReview] : [nextReview];
  // Create a new product object instead of mutating the cached one
  const updatedProduct = {
    ...product,
    reviews,
    reviewCount: reviews.length,
    rating: reviews.reduce((sum, item) => sum + Number(item.rating || 0), 0) / reviews.length,
  };
  catalogCache.set(`reviews:${updatedProduct.id}`, reviews);
  catalogCache.set(`product:${updatedProduct.id}`, updatedProduct);
  return reviews;
}

export async function searchProducts(query = '') {
  const normalized = query.trim().toLowerCase();
  const allProducts = await getProducts();
  if (!normalized) return allProducts;
  return allProducts.filter((product) => product.name.toLowerCase().includes(normalized));
}
