/**
 * Cloudinary URL transformation utility.
 *
 * Applies delivery-time transformations to Cloudinary URLs so the original
 * full-resolution image is preserved in storage while optimized versions
 * are served per context.
 */

type CloudinaryPreset = 'adminThumb' | 'productCard' | 'productDetail' | 'zoom';

const PRESETS: Record<CloudinaryPreset, string> = {
  adminThumb:    'w_80,h_80,c_fill,q_auto,f_auto',
  productCard:   'w_400,h_500,c_fill,q_auto,f_auto',
  productDetail: 'w_800,q_auto:best,f_auto',
  zoom:          '',
};

/**
 * Insert a Cloudinary transformation into a `res.cloudinary.com` URL.
 * Non-Cloudinary URLs are returned unchanged.
 *
 * @example
 * cloudinaryUrl(url, 'productCard')
 * // "https://res.cloudinary.com/demo/image/upload/w_400,h_500,c_fill,q_auto,f_auto/v123/folder/img.jpg"
 */
export function cloudinaryUrl(url: string, preset: CloudinaryPreset): string {
  if (!url.includes('res.cloudinary.com')) return url;

  const transform = PRESETS[preset];
  if (!transform) return url;

  // URL pattern: .../upload/v123/... → .../upload/<transform>/v123/...
  return url.replace('/upload/', `/upload/${transform}/`);
}
