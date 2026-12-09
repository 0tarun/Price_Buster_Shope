const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'dvf33cj9y';
const CLOUDINARY_URL = /^https?:\/\/res\.cloudinary\.com\/([^/]+)\/image\/upload\/(.+)$/i;

function resolveImage(resource) {
  const resourceCloudName = typeof resource === 'object' && resource !== null
    ? resource.cloudName
    : '';
  const value = typeof resource === 'object' && resource !== null
    ? resource.publicId
    : resource;
  if (typeof value !== 'string' || !value.trim()) return null;

  const cloudinaryMatch = value.match(CLOUDINARY_URL);
  if (cloudinaryMatch) {
    const [, cloudName, path] = cloudinaryMatch;
    const versionIndex = path.search(/(?:^|\/)v\d+\//);
    const publicId = versionIndex >= 0
      ? path.slice(path.indexOf('/', versionIndex + 1) + 1)
      : path.split('/').filter((segment) => !/^(?:f_auto|q_auto|c_[a-z]+|w_\d+|h_\d+|ar_[\d_:]+)$/.test(segment)).join('/');
    return { cloudName: cloudName || CLOUD_NAME, publicId: publicId.replace(/\.[a-z0-9]+(?:\?.*)?$/i, '') };
  }

  const cloudName = resourceCloudName || CLOUD_NAME;
  if (!cloudName) return null;
  // Clean publicId of leading/trailing slashes or file extension if any
  const cleanId = value.replace(/^\/+|\/+$/g, '').replace(/\.[a-z0-9]+(?:\?.*)?$/i, '');
  if (!/^[a-zA-Z0-9_./-]+$/.test(cleanId)) return null;
  return { cloudName, publicId: cleanId };
}

/**
 * @param {string|{publicId:string}} resource Cloudinary public ID or legacy Cloudinary image URL.
 * @param {{width?:number,height?:number,crop?:string}} options Image transformation options.
 * @returns {string} A responsive-ready Cloudinary image URL, or an empty string when unavailable.
 */
export function cldUrl(resource, options = {}) {
  const image = resolveImage(resource);
  if (image?.publicId && image?.cloudName) {
    const transformations = ['f_auto', 'q_auto', `c_${options.crop || 'fill'}`];
    if (Number.isFinite(options.width) && options.width > 0) transformations.push(`w_${Math.round(options.width)}`);
    if (Number.isFinite(options.height) && options.height > 0) transformations.push(`h_${Math.round(options.height)}`);
    const publicId = image.publicId.split('/').map(encodeURIComponent).join('/');
    return `https://res.cloudinary.com/${image.cloudName}/image/upload/${transformations.join(',')}/${publicId}`;
  }

  // Fallback: if resource is already a direct URL, return it as-is
  const rawString = typeof resource === 'object' && resource !== null ? resource.publicId : resource;
  if (typeof rawString === 'string' && (rawString.startsWith('http://') || rawString.startsWith('https://') || rawString.startsWith('/') || rawString.startsWith('data:'))) {
    return rawString;
  }

  return '';
}

/**
 * @param {string|{publicId:string}} resource Cloudinary public ID or legacy Cloudinary image URL.
 * @param {number[]} widths Responsive image widths.
 * @returns {string} Responsive image source set.
 */
export function cldSrcSet(resource, widths = [320, 480, 640, 960, 1280]) {
  const image = resolveImage(resource);
  if (!image?.publicId || !image?.cloudName) return undefined;
  return widths.map((width) => `${cldUrl(resource, { width })} ${width}w`).filter((item) => !item.startsWith(' ')).join(', ');
}
