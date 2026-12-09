import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { useListingParams } from '@/features/catalog/hooks/useListingParams';

function ListingParamsProbe() {
  const { filters, setFilter } = useListingParams();
  const location = useLocation();
  return (
    <>
      <output data-testid="filters">{JSON.stringify(filters)}</output>
      <output data-testid="search">{location.search}</output>
      <button type="button" onClick={() => setFilter('rating', 3)}>Set rating</button>
    </>
  );
}

describe('useListingParams', () => {
  it('restores valid filter values from the URL and resets pagination on change', () => {
    render(
      <MemoryRouter initialEntries={['/c/beauty/haircare/shampoo?brand=botanic,pure&minPrice=500&maxPrice=1500&rating=4&offers=discount&sort=price-asc&page=2']}>
        <ListingParamsProbe />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('filters').textContent).toContain('"page":2');
    expect(screen.getByTestId('filters').textContent).toContain('"brands":["botanic","pure"]');
    fireEvent.click(screen.getByRole('button', { name: 'Set rating' }));
    expect(screen.getByTestId('search').textContent).not.toContain('page=');
    expect(screen.getByTestId('search').textContent).toContain('rating=3');
  });

  it('ignores malformed and reversed URL values', () => {
    render(
      <MemoryRouter initialEntries={['/search?brand=not%20a%20slug&minPrice=900&maxPrice=10&rating=9&offers=unknown&sort=invalid&page=-1']}>
        <ListingParamsProbe />
      </MemoryRouter>,
    );

    expect(JSON.parse(screen.getByTestId('filters').textContent)).toEqual({
      brands: [],
      minPrice: null,
      maxPrice: null,
      rating: null,
      offers: [],
      sort: 'recommended',
      page: 1,
    });
  });
});
