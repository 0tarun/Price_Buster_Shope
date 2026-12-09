import styles from './Skeleton.module.css';

/**
 * @param {{count?:number,variant?:'product'|'category'}} props
 */
function Skeleton({ count = 8, variant = 'product' }) {
  return (
    <div className={`${styles.grid} ${variant === 'category' ? styles.categoryGrid : ''}`} aria-busy="true" aria-label="Loading items">
      {Array.from({ length: count }, (_, index) => (
        <div className={styles.card} key={index}>
          <span className={styles.media} />
          <span className={styles.line} />
          <span className={`${styles.line} ${styles.short}`} />
        </div>
      ))}
    </div>
  );
}

export default Skeleton;
