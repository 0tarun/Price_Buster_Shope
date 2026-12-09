import { preferences as defaultPreferences } from '@/data/account';
import { apiUrl, authApiUrl, fetchJson, readLocal, writeLocal } from '@/lib/apiClient';

const ADDRESS_KEY = 'price-buster-addresses';
const PREFERENCES_KEY = 'price-buster-preferences';
const WISHLIST_KEY = 'price-buster-wishlist';

export async function login(email, password, rememberMe) {
  return fetchJson(`${authApiUrl}/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password, rememberMe }),
  });
}

export async function registerAccount({ name, email, password }) {
  return fetchJson(`${authApiUrl}/register`, {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
}

export async function getCurrentUser() {
  return fetchJson(`${authApiUrl}/me`);
}

export async function logout() {
  return fetchJson(`${authApiUrl}/logout`, { method: 'POST' });
}

export async function getProfile() {
  const response = await getCurrentUser();
  return response.user;
}

export async function updateProfile(profile) {
  const response = await fetchJson(`${authApiUrl}/me`, {
    method: 'PUT',
    body: JSON.stringify({
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      dateOfBirth: profile.dateOfBirth,
    }),
  });
  return response.user;
}

export async function updatePassword({ currentPassword, newPassword }) {
  return fetchJson(`${authApiUrl}/password`, {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function getOrders() {
  if (apiUrl) return fetchJson(`${apiUrl}/account/orders`);
  return [];
}

export async function getAddresses() {
  if (apiUrl) return fetchJson(`${apiUrl}/account/addresses`);
  return readLocal(ADDRESS_KEY, []);
}

export async function saveAddress(address) {
  if (apiUrl) {
    return fetchJson(`${apiUrl}/account/addresses${address.id ? `/${address.id}` : ''}`, {
      method: address.id ? 'PUT' : 'POST',
      body: JSON.stringify(address),
    });
  }
  const current = await getAddresses();
  const savedAddress = address.id ? address : { ...address, id: `address-${Date.now()}` };
  const updated = address.id
    ? current.map((item) => (item.id === address.id ? savedAddress : item))
    : [...current, savedAddress];
  if (savedAddress.isDefault || !updated.some((item) => item.isDefault)) {
    return writeLocal(ADDRESS_KEY, updated.map((item) => ({ ...item, isDefault: item.id === savedAddress.id })));
  }
  return writeLocal(ADDRESS_KEY, updated);
}

export async function deleteAddress(id) {
  if (apiUrl) {
    await fetchJson(`${apiUrl}/account/addresses/${id}`, { method: 'DELETE' });
    return getAddresses();
  }
  const updated = (await getAddresses()).filter((address) => address.id !== id);
  if (!updated.some((address) => address.isDefault) && updated.length) updated[0].isDefault = true;
  return writeLocal(ADDRESS_KEY, updated);
}

export async function setDefaultAddress(id) {
  if (apiUrl) {
    return fetchJson(`${apiUrl}/account/addresses/${id}/default`, { method: 'PUT' });
  }
  return writeLocal(ADDRESS_KEY, (await getAddresses()).map((address) => ({ ...address, isDefault: address.id === id })));
}

export async function getPreferences() {
  if (apiUrl) return fetchJson(`${apiUrl}/account/preferences`);
  return readLocal(PREFERENCES_KEY, { ...defaultPreferences });
}

export async function savePreferences(preferences) {
  if (apiUrl) {
    return fetchJson(`${apiUrl}/account/preferences`, {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });
  }
  return writeLocal(PREFERENCES_KEY, preferences);
}

export async function getWishlist() {
  if (apiUrl) {
    const response = await fetchJson(`${apiUrl}/account/wishlist`);
    return response.productIds || response;
  }
  return readLocal(WISHLIST_KEY, []);
}

export async function saveWishlist(productIds) {
  if (apiUrl) {
    return fetchJson(`${apiUrl}/account/wishlist`, {
      method: 'PUT',
      body: JSON.stringify({ productIds }),
    });
  }
  return writeLocal(WISHLIST_KEY, productIds);
}
