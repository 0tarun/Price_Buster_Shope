import { useState } from 'react';
import { cldSrcSet, cldUrl } from '@/lib/cloudinary';
import styles from './CloudImage.module.css';

/**
 * @param {{publicId?:string|{publicId:string,cloudName?:string},alt:string,className?:string,imageClassName?:string,sizes?:string,aspectRatio?:string,priority?:boolean}} props
 */
function CloudImage({
  publicId,
  alt,
  className = '',
  imageClassName = '',
  sizes = '100vw',
  aspectRatio = '1 / 1',
  priority = false,
}) {
  const [failed, setFailed] = useState(false);
  const src = cldUrl(publicId);

  return (
    <span
      className={`${styles.frame} ${className}`.trim()}
      style={{ aspectRatio }}
    >
      {src && !failed ? (
        <img
          className={`${styles.image} ${imageClassName}`.trim()}
          src={src}
          srcSet={cldSrcSet(publicId)}
          sizes={sizes}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onError={() => setFailed(true)}
        />
      ) : (
        <span className={styles.placeholder} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={!alt}>
          ছবি যোগ করা হয়নি
        </span>
      )}
    </span>
  );
}

export default CloudImage;
