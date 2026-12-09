import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import FilterChips from '@/features/catalog/components/FilterChips';

const filters = {
  brands: ['botanic'],
  minPrice: 500,
  maxPrice: null,
  rating: null,
  offers: ['discount'],
};

describe('FilterChips', () => {
  it('removes an individual filter and supports clearing all filters', () => {
    const updateFilters = vi.fn();
    const onClear = vi.fn();
    render(<FilterChips filters={filters} brands={[{ slug: 'botanic', name: 'Botanic' }]} updateFilters={updateFilters} onClear={onClear} />);

    fireEvent.click(screen.getByRole('button', { name: /Botanic/ }));
    expect(updateFilters).toHaveBeenCalledWith({ brand: [] });
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onClear).toHaveBeenCalledOnce();
  });
});
