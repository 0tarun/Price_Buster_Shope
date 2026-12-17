import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight,
  CircleDot,
  Gem,
  HeartPulse,
  Home,
  LayoutGrid,
  Sparkles,
  Star,
  Target,
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import CategoryLink from '@/features/catalog/components/CategoryLink';
import { useHeroCategories } from '@/features/home/context/useHeroCategories';
import styles from './DepartmentNavigation.module.css';

const icons = { Sparkles, Home, CircleDot, Gem, HeartPulse, Star, Target, LayoutGrid };

function DepartmentNavigation({ tree = [], isLoading, error, onRetry }) {
  const { pathname } = useLocation();
  const [openId, setOpenId] = useState('');
  const [activeId, setActiveId] = useState('');
  const triggerRefs = useRef(new Map());
  const openTimer = useRef(null);
  const { setFullHero } = useHeroCategories();

  useEffect(() => () => window.clearTimeout(openTimer.current), []);

  const openAfterIntent = (category) => {
    window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => setOpenId(category.id), 150);
  };
  const closeMenu = () => {
    window.clearTimeout(openTimer.current);
    setOpenId('');
  };
  const openFromKeyboard = (category) => {
    setOpenId(category.id);
    window.requestAnimationFrame(() => {
      triggerRefs.current.get(category.id)?.parentElement
        ?.querySelector('[data-category-flyout] a')
        ?.focus();
    });
  };

  return (
    <aside id="home-department-navigation" className={`hero__sidebar ${styles.sidebar}`} onKeyDown={(event) => {
      if (event.key === 'Escape') {
        closeMenu();
        triggerRefs.current.get(openId)?.focus();
      }
    }}>
      <div className="hero__sidebar-title">SHOP BY DEPARTMENT</div>
      {isLoading ? <p className={styles.status}>Loading departments…</p> : null}
      {error ? <div className={styles.status} role="alert">{error}<button type="button" onClick={onRetry}>Try again</button></div> : null}
      <div className="hero__sidebar-list">
        {tree.map((department) => {
          const Icon = icons[department.icon] || LayoutGrid;
          const children = department.children || [];
          const departmentPath = `/c/${department.path}`;
          const active = pathname === departmentPath || pathname.startsWith(`${departmentPath}/`);
          const isOpen = openId === department.id;
          return (
            <div
              className={styles.department}
              key={department.id}
              onMouseEnter={() => children.length && openAfterIntent(department)}
              onMouseLeave={closeMenu}
              onFocusCapture={() => setActiveId(department.id)}
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setActiveId('');
              }}
            >
              <div className="hero__department-main">
                <CategoryLink
                  ref={(element) => {
                    if (element) triggerRefs.current.set(department.id, element);
                    else triggerRefs.current.delete(department.id);
                  }}
                  to={`/c/${department.path}`}
                  className={`${active || activeId === department.id ? 'hero__department hero__department--active' : 'hero__department'} ${styles.departmentLink}`}
                  aria-haspopup={children.length ? 'true' : undefined}
                  aria-expanded={children.length ? isOpen : undefined}
                  aria-current={active ? 'page' : undefined}
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowRight' && children.length) {
                      event.preventDefault();
                      openFromKeyboard(department);
                    }
                  }}
                  onClick={() => setFullHero(false)}
                  onFocus={() => children.length && setOpenId(department.id)}
                >
                  <Icon size="1.125rem" strokeWidth={1.7} aria-hidden="true" />
                  <span>{department.name}</span>
                  {children.length ? <ChevronRight className={styles.desktopChevron} size="0.875rem" aria-hidden="true" /> : null}
                </CategoryLink>
              </div>
              {isOpen && children.length ? (
                <nav className={styles.flyout} data-category-flyout aria-label={`${department.name} categories`}>
                  {children.map((child) => (
                    <div className={styles.flyoutGroup} key={child.id}>
                      <CategoryLink to={`/c/${child.path}`} className={styles.flyoutHeading} onClick={() => setFullHero(false)}>{child.name}</CategoryLink>
                      {child.children?.map((leaf) => (
                        <CategoryLink to={`/c/${leaf.path}`} className={styles.flyoutLink} key={leaf.id} onClick={() => setFullHero(false)}>{leaf.name}</CategoryLink>
                      ))}
                    </div>
                  ))}
                </nav>
              ) : null}
            </div>
          );
        })}
      </div>
      <Link to="/new" className="hero__sidebar-link">
        <span>Explore all categories</span><ChevronRight size="0.75rem" strokeWidth={2} />
      </Link>
    </aside>
  );
}

export default DepartmentNavigation;
