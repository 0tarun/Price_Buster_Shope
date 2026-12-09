import { ADMIN_KEY_STORAGE, catalogApiUrl, fetchJson } from '@/lib/apiClient';
import catalogCache from '@/lib/catalogCache';

export const catalogApiV1Url = `${catalogApiUrl.replace(/\/$/, '')}/v1`;

function withQuery(url, params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, Array.isArray(value) ? value.join(',') : String(value));
    }
  });
  const suffix = search.toString();
  return suffix ? `${url}?${suffix}` : url;
}

function getAdminHeaders() {
  const key = window.sessionStorage.getItem(ADMIN_KEY_STORAGE);
  if (!key) throw new Error('Please sign in to the admin dashboard.');
  return { 'x-admin-key': key };
}

export async function getProducts() {
  if (catalogCache.has('products')) return catalogCache.get('products');
  const result = await fetchJson(`${catalogApiUrl}/products`);
  catalogCache.set('products', result);
  return result;
}

export async function getHomepageSettings({ signal } = {}) {
  return fetchJson(`${catalogApiUrl}/site-settings/homepage`, { signal });
}

export const defaultCategories = [
  { id: 'cat-1', name: 'Beauty & personal care', slug: 'beauty', path: 'beauty', icon: 'Sparkles', children: [
    { id: 'cat-1-1', name: 'Haircare', slug: 'haircare', path: 'beauty/haircare', children: [
      { id: 'cat-1-1-1', name: 'Shampoo', slug: 'shampoo', path: 'beauty/haircare/shampoo' },
    ]},
  ]},
  { id: 'cat-2', name: 'Home & living', slug: 'home-living', path: 'home-living', icon: 'Home', children: [] },
  { id: 'cat-3', name: 'Electronics', slug: 'electronics', path: 'electronics', icon: 'CircleDot', children: [] },
  { id: 'cat-4', name: 'Fashion & accessories', slug: 'fashion-accessories', path: 'fashion-accessories', icon: 'Gem', children: [] },
  { id: 'cat-5', name: 'Health & wellness', slug: 'health-wellness', path: 'health-wellness', icon: 'HeartPulse', children: [] },
  { id: 'cat-6', name: 'Baby & kids', slug: 'baby-kids', path: 'baby-kids', icon: 'Star', children: [] },
  { id: 'cat-7', name: 'Sports & outdoors', slug: 'sports-outdoors', path: 'sports-outdoors', icon: 'Target', children: [] },
  { id: 'cat-8', name: 'Grocery & essentials', slug: 'grocery-essentials', path: 'grocery-essentials', icon: 'LayoutGrid', children: [] },
];

function fallbackListing(products, params = {}) {
  const page = Number(params.page) || 1;
  const pageSize = 12;
  let filtered = [...products];

  if (params.category) {
    const cat = String(params.category).toLowerCase();
    filtered = filtered.filter((p) =>
      (p.categoryPath && p.categoryPath.toLowerCase().startsWith(cat)) ||
      (p.category && p.category.toLowerCase().startsWith(cat))
    );
  }

  if (params.q) {
    const q = String(params.q).toLowerCase().trim();
    filtered = filtered.filter((p) =>
      p.name?.toLowerCase().includes(q) ||
      p.brand?.toLowerCase().includes(q) ||
      p.shortDescription?.toLowerCase().includes(q)
    );
  }

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const pagedProducts = filtered.slice(start, start + pageSize);

  return {
    products: pagedProducts,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    facets: {
      categories: [],
      brands: [],
      price: { min: 0, max: 0 },
      ratings: [{ rating: 4, count: 0 }, { rating: 3, count: 0 }],
      offers: [],
    },
    filters: params,
  };
}

export async function getCategoryTree({ signal } = {}) {
  try {
    const result = await fetchJson(`${catalogApiV1Url}/categories/tree`, { signal });
    if (result?.tree?.length) return result;
    return { tree: defaultCategories };
  } catch {
    return { tree: defaultCategories };
  }
}

export async function resolveCategory(path, { signal } = {}) {
  try {
    return await fetchJson(withQuery(`${catalogApiV1Url}/categories/resolve`, { path }), { signal });
  } catch (error) {
    const findInTree = (nodes, targetPath) => {
      for (const node of nodes) {
        if (node.path === targetPath) return node;
        if (node.children?.length) {
          const found = findInTree(node.children, targetPath);
          if (found) return found;
        }
      }
      return null;
    };
    const category = findInTree(defaultCategories, path);
    if (category) {
      return {
        category,
        trail: [{ id: category.id, name: category.name, path: category.path }],
      };
    }
    throw error;
  }
}

export async function getPopularProducts(categoryId, { signal } = {}) {
  try {
    const result = await fetchJson(`${catalogApiV1Url}/categories/${encodeURIComponent(categoryId)}/popular-products`, { signal });
    return result.products;
  } catch {
    const all = await getProducts();
    return all.slice(0, 8);
  }
}

export async function getProductListing(params, { signal } = {}) {
  try {
    return await fetchJson(withQuery(`${catalogApiV1Url}/products`, params), { signal });
  } catch {
    const allProducts = await getProducts();
    return fallbackListing(allProducts, params);
  }
}

export async function searchCatalog(params, { signal } = {}) {
  try {
    return await fetchJson(withQuery(`${catalogApiV1Url}/search`, params), { signal });
  } catch {
    const allProducts = await getProducts();
    return fallbackListing(allProducts, params);
  }
}

export async function getSearchSuggestions(query, { signal } = {}) {
  try {
    return await fetchJson(withQuery(`${catalogApiV1Url}/search/suggest`, { q: query }), { signal });
  } catch {
    const all = await getProducts();
    const q = (query || '').toLowerCase().trim();
    const suggestions = all
      .filter((p) => p.name?.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => ({ text: p.name, category: p.categoryLabel || p.category }));
    return { suggestions };
  }
}

export async function getBrands({ signal } = {}) {
  try {
    const result = await fetchJson(`${catalogApiV1Url}/brands`, { signal });
    if (result?.brands?.length) return result.brands;
    throw new Error('Empty brands');
  } catch {
    try {
      const allProducts = await getProducts();
      const unique = [...new Set(allProducts.map((p) => p.brand?.trim()).filter(Boolean))];
      if (!unique.length) return [];
      return unique.map((name, index) => ({
        id: `brand-${index}`,
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      }));
    } catch {
      return [];
    }
  }
}

export function hasAdminKey() {
  return Boolean(window.sessionStorage.getItem(ADMIN_KEY_STORAGE));
}

export async function loginAdmin(key) {
  await fetchJson(`${catalogApiUrl}/admin/login`, {
    method: 'POST',
    body: JSON.stringify({ key }),
  });
  window.sessionStorage.setItem(ADMIN_KEY_STORAGE, key);
}

export function logoutAdmin() {
  window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
}

export async function uploadAdminImage(file) {
  return uploadAdminMedia(file);
}

export async function uploadAdminVideo(file) {
  return uploadAdminMedia(file);
}

async function uploadAdminMedia(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await fetch(`${catalogApiUrl}/admin/upload`, {
    method: 'POST',
    headers: getAdminHeaders(),
    body: formData,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || `Upload failed: ${response.status}`);
  return data;
}

export async function getAdminProducts() {
  return fetchJson(`${catalogApiUrl}/admin/products`, { headers: getAdminHeaders() });
}

export async function getAdminHomepageSettings() {
  return fetchJson(`${catalogApiUrl}/admin/homepage`, { headers: getAdminHeaders() });
}

export async function saveAdminProduct(product, mongoId) {
  const saved = await fetchJson(
    `${catalogApiUrl}/admin/products${mongoId ? `/${encodeURIComponent(mongoId)}` : ''}`,
    {
      method: mongoId ? 'PUT' : 'POST',
      headers: getAdminHeaders(),
      body: JSON.stringify(product),
    },
  );
  catalogCache.delete('products');
  catalogCache.delete(`product:${saved.id}`);
  return saved;
}

export async function deleteAdminProduct(mongoId) {
  await fetchJson(`${catalogApiUrl}/admin/products/${encodeURIComponent(mongoId)}`, {
    method: 'DELETE',
    headers: getAdminHeaders(),
  });
  catalogCache.clear();
}

export async function saveHomepageSettings(homepage) {
  return fetchJson(`${catalogApiUrl}/admin/homepage`, {
    method: 'PUT',
    headers: getAdminHeaders(),
    body: JSON.stringify(homepage),
  });
}
