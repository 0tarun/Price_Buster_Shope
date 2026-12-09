import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import CategoryLink from '@/features/catalog/components/CategoryLink';
import { useCategoryTree, usePrefetchCategoryTree } from '@/features/catalog/hooks/useCategoryTree';
import styles from './CategoryMenu.module.css';

function CategoryMenu() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const query = useCategoryTree();
  const prefetchTree = usePrefetchCategoryTree();
  const tree = query.data?.tree || [];

  useEffect(() => {
    const request = window.requestIdleCallback
      ? window.requestIdleCallback(prefetchTree, { timeout: 1500 })
      : window.setTimeout(prefetchTree, 500);
    return () => {
      if (window.cancelIdleCallback) window.cancelIdleCallback(request);
      else window.clearTimeout(request);
    };
  }, [prefetchTree]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.requestAnimationFrame(() => {
      menuRef.current?.querySelector('a')?.focus();
    });
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const closeMenu = () => setOpen(false);
  const toggleMenu = () => setOpen((value) => !value);

  return (
    <div className={`navbar__category-wrap ${styles.wrap}`} ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        className="navbar__category-button"
        onClick={toggleMenu}
        aria-expanded={open}
        aria-controls="all-categories-menu"
        aria-label="Toggle categories menu"
      >
        {open ? <X size="1.25rem" strokeWidth={1.8} /> : <Menu size="1.25rem" strokeWidth={1.8} />}
        <span>All categories</span>
      </button>
      {open ? (
        <div
          ref={menuRef}
          id="all-categories-menu"
          className={styles.menu}
          role="region"
          aria-label="All categories"
        >
          {query.isPending ? <p className={styles.status}>Loading categories…</p> : null}
          {query.isError ? (
            <div className={styles.status} role="alert">
              <span>{query.error.message}</span>
              <button type="button" onClick={() => query.refetch()}>Try again</button>
            </div>
          ) : null}
          {!query.isPending && !query.isError ? (
            <nav className={styles.grid} aria-label="Categories">
              {tree.map((category) => (
                <div className={styles.group} key={category.id}>
                  <div className={styles.groupHeading}>
                    <CategoryLink to={`/c/${category.path}`} onClick={closeMenu}>{category.name}</CategoryLink>
                  </div>
                  {category.children?.map((child) => (
                    <div className={styles.child} key={child.id}>
                      <CategoryLink to={`/c/${child.path}`} onClick={closeMenu}>{child.name}</CategoryLink>
                    </div>
                  ))}
                </div>
              ))}
            </nav>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default CategoryMenu;
