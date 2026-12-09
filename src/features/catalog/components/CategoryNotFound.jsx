import { Link } from 'react-router-dom';
import CategoryLink from './CategoryLink';
import styles from './CategoryNotFound.module.css';

/**
 * @param {{categories:Array<object>}} props
 */
function CategoryNotFound({ categories }) {
  return (
    <div className={styles.page}>
      <span className={styles.eyebrow}>Category</span>
      <h1>We could not find that category</h1>
      <p>Try one of the departments below, or return to the shop home.</p>
      <Link to="/" className={styles.homeLink}>Back to home</Link>
      {categories.length ? (
        <nav className={styles.topCategories} aria-label="Top categories">
          {categories.map((category) => (
            <CategoryLink key={category.id} to={`/c/${category.path}`}>
              {category.name}
            </CategoryLink>
          ))}
        </nav>
      ) : null}
    </div>
  );
}

export default CategoryNotFound;
