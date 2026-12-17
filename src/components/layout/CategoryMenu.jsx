import { useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { usePrefetchCategoryTree } from '@/features/catalog/hooks/useCategoryTree';
import { useHeroCategories } from '@/features/home/context/useHeroCategories';

function CategoryMenu() {
  const prefetchTree = usePrefetchCategoryTree();
  const { fullHero, setFullHero } = useHeroCategories();

  useEffect(() => {
    const request = window.requestIdleCallback
      ? window.requestIdleCallback(prefetchTree, { timeout: 1500 })
      : window.setTimeout(prefetchTree, 500);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(request);
      else window.clearTimeout(request);
    };
  }, [prefetchTree]);

  const toggleDepartments = () => setFullHero((value) => !value);

  return (
    <div className="navbar__category-wrap">
      <button
        type="button"
        className="navbar__category-button"
        onClick={toggleDepartments}
        aria-expanded={!fullHero}
        aria-controls="home-department-navigation"
        aria-label="Toggle department sidebar"
      >
        {fullHero ? <Menu size="1.25rem" strokeWidth={1.8} /> : <X size="1.25rem" strokeWidth={1.8} />}
        <span>All categories</span>
      </button>
    </div>
  );
}

export default CategoryMenu;
