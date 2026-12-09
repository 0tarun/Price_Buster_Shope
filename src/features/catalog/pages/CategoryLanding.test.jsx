import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CategoryLanding from '@/features/catalog/pages/CategoryLanding';

vi.mock('@/services/catalogApi', () => ({ getPopularProducts: vi.fn() }));
vi.mock('@/features/catalog/hooks/useWishlist', () => ({
  useWishlist: () => ({ ids: [], isBusy: () => false, toggle: vi.fn() }),
}));

import { getPopularProducts } from '@/services/catalogApi';

describe('CategoryLanding', () => {
  beforeEach(() => {
    getPopularProducts.mockResolvedValue([]);
  });

  it('renders API category content and child category routes', async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CategoryLanding
            category={{
              id: 'category-id',
              path: 'beauty/haircare',
              name: 'Haircare',
              subtitle: 'Care for every hair type.',
              children: [{ id: 'shampoo-id', path: 'beauty/haircare/shampoo', name: 'Shampoo' }],
            }}
            trail={[{ name: 'Beauty', path: 'beauty' }, { name: 'Haircare', path: 'beauty/haircare' }]}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Haircare' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Shampoo/ }).getAttribute('href')).toBe('/c/beauty/haircare/shampoo');
  });
});
