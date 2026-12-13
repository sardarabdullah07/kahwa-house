import { useState } from 'react';
import { Link } from 'react-router-dom';
import ProductArt from './ProductArt.jsx';
import QuickView from './QuickView.jsx';
import Highlight from './Highlight.jsx';
import { Stars, BagIcon, HeartIcon, CompareIcon, EyeIcon } from './Icons.jsx';
import { rs } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';

export default function ProductCard({ product, query = '' }) {
  const { add } = useCart();
  const { wishlist, toggleWish, compare, toggleCompare } = useSaved();
  const [quick, setQuick] = useState(false);
  const off = product.compareAt ? Math.round((1 - product.price / product.compareAt) * 100) : 0;
  const soldOut = product.stock === 0;
  const wished = wishlist.includes(product.id);
  const comparing = compare.includes(product.id);
  return (
    <article className="card">
      <div className="card__media">
        <Link to={`/product/${product.id}`} aria-label={product.name} tabIndex="-1">
          <ProductArt product={product} />
        </Link>
        {off > 0 && !soldOut && <span className="badge badge--sale">Save {off}%</span>}
        {soldOut && <span className="badge badge--out">Sold out</span>}
        <div className="card__actions">
          <button className={`round-btn heart ${wished ? 'is-on' : ''}`} onClick={() => toggleWish(product)} aria-pressed={wished}
            aria-label={wished ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`} title={wished ? 'Saved' : 'Save to wishlist'}>
            <HeartIcon filled={wished} width="18" height="18" />
          </button>
          <button className="round-btn" onClick={() => setQuick(true)} aria-label={`Quick view of ${product.name}`} title="Quick view">
            <EyeIcon width="18" height="18" />
          </button>
        </div>
        <button className="card__add" disabled={soldOut} onClick={() => add(product)}>
          <BagIcon width="18" height="18" /> {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
      <div className="card__body">
        <p className="card__cat">{product.category}</p>
        <h3 className="card__name"><Link to={`/product/${product.id}`}><Highlight text={product.name} query={query} /></Link></h3>
        <p className="card__meta"><Stars value={product.rating} /><span>{product.weight}</span></p>
        <div className="card__foot">
          <p className="price">
            {rs(product.price)}
            {product.compareAt && <s>{rs(product.compareAt)}</s>}
          </p>
          <label className={`compare-check ${comparing ? 'is-on' : ''}`}>
            <input type="checkbox" checked={comparing} onChange={() => toggleCompare(product)} />
            <CompareIcon width="15" height="15" /> Compare
          </label>
        </div>
      </div>
      {quick && <QuickView product={product} onClose={() => setQuick(false)} />}
    </article>
  );
}
