import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Pagination from '@/components/ui/Pagination';

describe('Pagination', () => {
  it('marks the active page and reports the requested next page', () => {
    const onChange = vi.fn();
    render(<Pagination page={3} totalPages={8} onChange={onChange} />);

    expect(screen.getByRole('button', { name: '3' }).getAttribute('aria-current')).toBe('page');
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenCalledWith(4);
  });
});
