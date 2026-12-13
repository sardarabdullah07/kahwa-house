import { Link } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useSaved, MAX_COMPARE } from '../context/SavedContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import ProductArt from '../components/ProductArt.jsx';
import { CloseIcon, Stars } from '../components/Icons.jsx';
import { rs } from '../api.js';

const per100g = (p) => {
  const m = /^(\d+(?:\.\d+)?)\s*g\b/i.exec(p.weight || '');
  return m ? Math.round((p.price / Number(m[1])) * 100) : null;
};

export default function Compare() {
  const { products } = useProducts();
  const { compare, toggleCompare, clearCompare } = useSaved();
  const { add } = useCart();
  const list = compare.map((id) => products.find((p) => p.id === id)).filter(Boolean);

  if (list.length < 2) {
    return (
      <div className="wrap empty section">
        <h1>Compare products</h1>
        <p>{list.length === 1 ? `You have picked ${list[0].name}. Pick at least one more product to compare.` : `Tick “Compare” on up to ${MAX_COMPARE} products to see them side by side.`}</p>
        <Link to="/shop" className="btn">Choose products</Link>
      </div>
    );
  }

  const cheapest = Math.min(...list.map((p) => p.price));
  const best = Math.max(...list.map((p) => p.rating || 0));
  const unit = list.map(per100g).filter(Boolean);
  const bestUnit = unit.length > 1 ? Math.min(...unit) : null;
  const rows = [
    ['Price', (p) => <span className={p.price === cheapest ? 'win' : ''}>{rs(p.price)}{p.price === cheapest && <small>Lowest price</small>}</span>],
    ['Price per 100 g', (p) => { const u = per100g(p); return u ? <span className={u === bestUnit ? 'win' : ''}>{rs(u)}{u === bestUnit && <small>Best value</small>}</span> : <span className="muted">Not sold by weight</span>; }],
    ['Rating', (p) => <span className={p.rating && p.rating === best ? 'win' : ''}><Stars value={p.rating} />{p.rating && p.rating === best ? <small>Top rated</small> : null}</span>],
    ['Category', (p) => p.category],
    ['Size', (p) => p.weight],
    ['Origin', (p) => p.origin],
    ['Caffeine', (p) => (p.caffeine ? (p.caffeine === 'None' ? 'Caffeine free' : p.caffeine) : '—')],
    ['Tasting notes', (p) => (p.notes || []).join(', ')],
    ['Units sold', (p) => p.sold],
    ['Availability', (p) => <span className={p.stock === 0 ? 'text-danger' : ''}>{p.stock === 0 ? 'Sold out' : p.stock <= 10 ? `Only ${p.stock} left` : 'In stock'}</span>],
  ];

  return (
    <div className="wrap section">
      <div className="page-head">
        <div>
          <h1>Compare products</h1>
          <p className="muted">The best value in each row is marked.</p>
        </div>
        <button className="btn btn--ghost" onClick={clearCompare}>Clear comparison</button>
      </div>
      <div className="table-wrap compare-wrap">
        <table className="compare" style={{ '--cols': list.length }}>
          <thead>
            <tr>
              <th scope="col"><span className="sr-only">Feature</span></th>
              {list.map((p) => (
                <th key={p.id} scope="col">
                  <div className="compare__prod">
                    <button className="icon-btn compare__x" onClick={() => toggleCompare(p)} aria-label={`Remove ${p.name}`}><CloseIcon width="16" height="16" /></button>
                    <Link to={`/product/${p.id}`} className="compare__art"><ProductArt product={p} /></Link>
                    <Link to={`/product/${p.id}`} className="compare__name">{p.name}</Link>
                    <button className="btn btn--block" disabled={!p.stock} onClick={() => add(p)}>{p.stock ? 'Add to cart' : 'Sold out'}</button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, cell]) => (
              <tr key={label}><th scope="row">{label}</th>{list.map((p) => <td key={p.id}>{cell(p)}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
