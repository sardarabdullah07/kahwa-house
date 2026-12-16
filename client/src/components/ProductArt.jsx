import { asset } from '../api.js';
import { useState } from 'react';

// Product photo. Falls back to a neutral monogram tile when a product has no
// image yet (for example one just added in the admin dashboard) or it fails to load.
export default function ProductArt({ product, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  const { name = '', image } = product;

  if (!image || failed) {
    return (
      <span className={`art art--empty ${className}`} role="img" aria-label={name || 'Product image'}>
        <span aria-hidden="true">{(name.trim()[0] || 'K').toUpperCase()}</span>
      </span>
    );
  }
  return (
    <img
      className={`art ${className}`}
      src={asset(image)}
      alt={name}
      width="900"
      height="900"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
