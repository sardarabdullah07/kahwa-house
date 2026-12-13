import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import ProductArt from '../components/ProductArt.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { MinusIcon, PlusIcon, Stars, TruckIcon, HeartIcon, CompareIcon } from '../components/Icons.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import { LineSkeletons } from '../components/Feedback.jsx';
import { rs } from '../api.js';

export default function ProductPage() {
  const { id } = useParams();
  const { products, loading } = useProducts();
  const { add } = useCart();
  const { wishlist, toggleWish, compare, toggleCompare, recent, addRecent } = useSaved();
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('details');
  const p = products.find((x) => x.id === id);
  useEffect(() => { if (p) addRecent(p.id); setQty(1); }, [id, Boolean(p)]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return (
      <div className="wrap pdp" aria-busy="true">
        <div className="pdp__media sk sk--media" />
        <div className="pdp__info"><LineSkeletons rows={6} /></div>
      </div>
    );
  }
  if (!p) {
    return (
      <div className="wrap empty section">
        <h1>This product is no longer available</h1>
        <p>It may have been removed from the store.</p>
        <Link to="/shop" className="btn">Browse all products</Link>
      </div>
    );
  }

  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
  const seen = recent.filter((x) => x !== p.id).map((x) => products.find((r) => r.id === x)).filter(Boolean).slice(0, 4);
  const wished = wishlist.includes(p.id);
  const comparing = compare.includes(p.id);
  const off = p.compareAt ? Math.round((1 - p.price / p.compareAt) * 100) : 0;

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link to="/">Home</Link> / <Link to={`/shop?category=${encodeURIComponent(p.category)}`}>{p.category}</Link> / <span>{p.name}</span>
      </nav>
      <div className="pdp">
        <div className="pdp__media">
          <ProductArt product={p} eager />
        </div>
        <div className="pdp__info">
          <p className="card__cat">{p.category}</p>
          <h1>{p.name}</h1>
          <p className="pdp__rating"><Stars value={p.rating} /> <span className="muted">{p.sold} sold</span></p>
          <p className="pdp__price">
            {rs(p.price)} {p.compareAt && <><s>{rs(p.compareAt)}</s> <span className="badge badge--sale badge--inline">{off}% off</span></>}
          </p>
          <p className="pdp__desc">{p.description}</p>

          <div className="tabs">
            <div role="tablist" aria-label="Product information" className="tabs__list">
              {[['details', 'Details'], ['brew', p.category === 'Teaware' ? 'Care' : 'How to brew'], ['delivery', 'Delivery & returns']].map(([k, label]) => (
                <button key={k} role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>{label}</button>
              ))}
            </div>
            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="tabs__panel" key={tab}>
              {tab === 'details' && (
                <dl className="facts">
                  <div><dt>Size</dt><dd>{p.weight}</dd></div>
                  <div><dt>Origin</dt><dd>{p.origin}</dd></div>
                  {p.caffeine && <div><dt>Caffeine</dt><dd>{p.caffeine === 'None' ? 'Caffeine free' : p.caffeine}</dd></div>}
                  <div><dt>{p.category === 'Teaware' ? 'Details' : 'Tasting notes'}</dt><dd>{p.notes.join(', ')}</dd></div>
                </dl>
              )}
              {tab === 'brew' && (p.category === 'Teaware'
                ? <p>Rinse with warm water before first use. Hand wash with a soft cloth and dry straight away; avoid the microwave for metal and painted pieces.</p>
                : p.category === 'Spices'
                  ? <p>Keep in an airtight jar away from heat and light. Crush whole spices just before use for the strongest aroma.</p>
                  : <p>Use one heaped teaspoon for each cup. Brew green and herbal teas at 80–90 °C for 2–3 minutes and black teas at a full boil for 3–5 minutes. Kahwa is best simmered with cardamom and a few strands of saffron.</p>)}
              {tab === 'delivery' && <p>Delivered in 1–2 days in Islamabad and Rawalpindi and 3–5 days elsewhere. Shipping is Rs. 250, free on orders over Rs. 3,000. Unopened items can be returned within 7 days.</p>}
            </div>
          </div>

          <p className={`stock ${p.stock === 0 ? 'stock--out' : p.stock <= 10 ? 'stock--low' : ''}`}>
            {p.stock === 0 ? 'Sold out' : p.stock <= 10 ? `Only ${p.stock} left` : 'In stock'}
          </p>

          {p.stock > 0 && (
            <div className="buy">
              <div className="qty" role="group" aria-label="Quantity">
                <button className="icon-btn" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity"><MinusIcon /></button>
                <output aria-live="polite">{qty}</output>
                <button className="icon-btn" onClick={() => setQty(Math.min(p.stock, qty + 1))} aria-label="Increase quantity"><PlusIcon /></button>
              </div>
              <button className="btn btn--large" onClick={() => add(p, qty)}>Add to cart, {rs(p.price * qty)}</button>
            </div>
          )}
          <div className="pdp__save">
            <button className={`btn btn--ghost heart ${wished ? 'is-on' : ''}`} onClick={() => toggleWish(p)} aria-pressed={wished}>
              <HeartIcon filled={wished} width="18" height="18" /> {wished ? 'Saved to wishlist' : 'Save to wishlist'}
            </button>
            <button className={`btn btn--ghost ${comparing ? 'is-on' : ''}`} onClick={() => toggleCompare(p)} aria-pressed={comparing}>
              <CompareIcon width="18" height="18" /> {comparing ? 'Added to compare' : 'Compare'}
            </button>
          </div>
          <p className="ship-note"><TruckIcon /> 1–2 days in Islamabad and Rawalpindi, 3–5 days elsewhere.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="section">
          <div className="section__head"><h2>More {p.category.toLowerCase()}</h2></div>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
      {seen.length > 0 && (
        <section className="section section--tight">
          <div className="section__head"><h2>Recently viewed</h2></div>
          <div className="grid">{seen.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </div>
  );
}
