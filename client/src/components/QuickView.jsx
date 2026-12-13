import { useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from './Modal.jsx';
import ProductArt from './ProductArt.jsx';
import { HeartIcon, MinusIcon, PlusIcon, Stars } from './Icons.jsx';
import { rs } from '../api.js';
import { useCart } from '../context/CartContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';

// Product summary in a dialog, so shoppers can add to cart without leaving the list.
export default function QuickView({ product: p, onClose }) {
  const { add } = useCart();
  const { wishlist, toggleWish } = useSaved();
  const [qty, setQty] = useState(1);
  const wished = wishlist.includes(p.id);
  return (
    <Modal title={p.name} onClose={onClose} wide>
      <div className="qv">
        <div className="qv__media"><ProductArt product={p} eager /></div>
        <div className="qv__info">
          <p className="card__cat">{p.category} · {p.origin}</p>
          <p className="pdp__rating"><Stars value={p.rating} /> <span className="muted">{p.sold} sold</span></p>
          <p className="pdp__price">{rs(p.price)} {p.compareAt && <s>{rs(p.compareAt)}</s>}</p>
          <p>{p.description}</p>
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
              <button className="btn" onClick={() => { add(p, qty); onClose(); }}>Add to cart, {rs(p.price * qty)}</button>
            </div>
          )}
          <div className="qv__links">
            <button className={`btn btn--ghost heart ${wished ? 'is-on' : ''}`} onClick={() => toggleWish(p)} aria-pressed={wished}>
              <HeartIcon filled={wished} width="18" height="18" /> {wished ? 'Saved' : 'Save to wishlist'}
            </button>
            <Link to={`/product/${p.id}`} className="link" onClick={onClose}>Full details</Link>
          </div>
        </div>
      </div>
    </Modal>
  );
}
