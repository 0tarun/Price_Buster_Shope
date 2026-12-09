import { Link } from 'react-router-dom';
import styles from './EmptyState.module.css';

/**
 * @param {{title:string,description?:string,actionLabel?:string,actionHref?:string,onAction?:()=>void}} props
 */
function EmptyState({ title, description, actionLabel, actionHref, onAction }) {
  return (
    <section className={styles.state} aria-live="polite">
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {actionHref && actionLabel ? <Link to={actionHref}>{actionLabel}</Link> : null}
      {onAction && actionLabel ? <button type="button" onClick={onAction}>{actionLabel}</button> : null}
    </section>
  );
}

export default EmptyState;
