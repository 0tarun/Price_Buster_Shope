import { apiUrl, fetchJson } from '@/lib/apiClient';

export async function submitOrder(payload) {
  if (apiUrl) {
    return fetchJson(`${apiUrl}/orders`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  return {
    ok: true,
    orderId: `PB-${Date.now()}`,
    message: 'Order submitted locally',
  };
}
