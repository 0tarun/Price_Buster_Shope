import { ChevronRight, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './Breadcrumb.module.css';

/**
 * @param {{items:Array<{label:string,href?:string}>}} props
 */
function Breadcrumb({ items }) {
  return (
    <nav className={styles.breadcrumb} aria-label="Breadcrumb">
      <ol>
        {items.map((item, index) => {
          const current = index === items.length - 1;
          const isHome = index === 0 && item.href === '/';
          return (
            <li key={`${item.label}-${index}`}>
              {current || !item.href ? (
                <span className={styles.current} aria-current={current ? 'page' : undefined}>
                  {item.label}
                </span>
              ) : (
                <Link to={item.href} className={styles.link}>
                  {isHome ? <Home size="0.8125rem" strokeWidth={2} aria-hidden="true" /> : null}
                  <span>{item.label}</span>
                </Link>
              )}
              {!current ? <ChevronRight className={styles.separator} size="0.75rem" aria-hidden="true" /> : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default Breadcrumb;
