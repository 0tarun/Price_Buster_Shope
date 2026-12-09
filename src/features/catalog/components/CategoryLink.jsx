import { forwardRef } from 'react';
import { Link } from 'react-router-dom';

function prefetchCategoryViews() {
  import('@/features/catalog/pages/CategoryLanding');
  import('@/features/catalog/pages/ProductListing');
}

/**
 * @param {import('react-router-dom').LinkProps} props
 */
const CategoryLink = forwardRef(function CategoryLink({ to, onFocus, onPointerEnter, ...props }, ref) {
  return (
    <Link
      {...props}
      ref={ref}
      to={to}
      onFocus={(event) => {
        prefetchCategoryViews();
        onFocus?.(event);
      }}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') prefetchCategoryViews();
        onPointerEnter?.(event);
      }}
    />
  );
});

export default CategoryLink;
