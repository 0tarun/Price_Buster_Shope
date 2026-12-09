import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import ProductListing from '@/features/catalog/pages/ProductListing';

vi.mock('@/features/catalog/hooks/useProductListing', () => ({
  useProductListing: () => ({
    data: {
      products: [],
      total: 0,
      page: 1,
      totalPages: 0,
      facets: { categories: [], brands: [], price: { min: 0, max: 0 }, ratings: [], offers: [] },
    },
    isPending: false,
    isFetching: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));
vi.mock('@/features/catalog/hooks/useWishlist', () => ({
  useWishlist: () => ({ ids: [], isBusy: () => false, toggle: vi.fn() }),
}));

describe('ProductListing', () => {
  it('shows the empty result state and clears URL filters', () => {
    render(
      <MemoryRouter initialEntries={['/c/beauty/haircare/shampoo?brand=botanic']}>
        <ProductListing category={{ id: 'shampoo-id', name: 'Shampoo', path: 'beauty/haircare/shampoo' }} trail={[]} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'No finds match these filters' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.queryByRole('button', { name: /Botanic/ })).toBeNull();
  });
});
