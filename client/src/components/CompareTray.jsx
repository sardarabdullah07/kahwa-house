import { Link, useLocation } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useSaved, MAX_COMPARE } from '../context/SavedContext.jsx';
import ProductArt from './ProductArt.jsx';
import { CloseIcon } from './Icons.jsx';

// Bar that slides up from the bottom while products are picked for comparison.
export default function CompareTray() {
  const { products } = useProducts();
  const { compare, toggleCompare, clearCompare } = useSaved();
  const { pathname } = useLocation();
  const list = compare.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  if (!list.length || pathname === '/compare' || pathname.startsWith('/admin')) return null;
  return (
    <aside className="tray" aria-label="Products to compare">
      <div className="wrap tray__inner">
        <p className="tray__label"><strong>Compare</strong> <span>{list.length} of {MAX_COMPARE}</span></p>
        <ul className="tray__list">
          {list.map((p) => (
            <li key={p.id}>
              <span className="tray__art"><ProductArt product={p} /></span>
              <span className="tray__name">{p.name}</span>
              <button className="icon-btn" onClick={() => toggleCompare(p)} aria-label={`Remove ${p.name} from comparison`}><CloseIcon width="14" height="14" /></button>
            </li>
          ))}
        </ul>
        <div className="tray__tools">
          <button className="link" onClick={clearCompare}>Clear</button>
          {list.length < 2
            ? <span className="tray__hint">Pick one more product</span>
            : <Link to="/compare" className="btn">Compare {list.length} products</Link>}
        </div>
      </div>
    </aside>
  );
}
