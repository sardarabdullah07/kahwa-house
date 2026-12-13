import { Link } from 'react-router-dom';
import { FREE_SHIPPING_AT, useCart } from '../context/CartContext.jsx';
import ProductArt from '../components/ProductArt.jsx';
import { MinusIcon, PlusIcon, TrashIcon } from '../components/Icons.jsx';
import { rs } from '../api.js';

export function Summary({ children }) {
  const { subtotal, shipping, total } = useCart();
  const left = FREE_SHIPPING_AT - subtotal;
  return (
    <aside className="summary">
      <h2>Order summary</h2>
      <dl>
        <div><dt>Subtotal</dt><dd>{rs(subtotal)}</dd></div>
        <div><dt>Shipping</dt><dd>{shipping ? rs(shipping) : 'Free'}</dd></div>
        <div className="summary__total"><dt>Total</dt><dd>{rs(total)}</dd></div>
      </dl>
      {left > 0 && subtotal > 0 && (
        <div className="progress">
          <p>Add {rs(left)} more for free shipping.</p>
          <div className="progress__bar"><span style={{ width: `${(subtotal / FREE_SHIPPING_AT) * 100}%` }} /></div>
        </div>
      )}
      {children}
    </aside>
  );
}

export default function Cart() {
  const { items, setQty, remove } = useCart();

  if (!items.length) {
    return (
      <div className="wrap empty section">
        <h1>Your cart is empty</h1>
        <p>Browse the shop and add a tea or two. Orders over Rs. 3,000 ship free.</p>
        <Link to="/shop" className="btn btn--large">Start shopping</Link>
      </div>
    );
  }

  return (
    <div className="wrap section">
      <h1>Your cart</h1>
      <div className="checkout-grid">
        <ul className="lines">
          {items.map((it) => (
            <li key={it.id} className="line">
              <Link to={`/product/${it.id}`} className="line__art"><ProductArt product={it} /></Link>
              <div className="line__info">
                <Link to={`/product/${it.id}`} className="line__name">{it.name}</Link>
                <p className="muted">{it.weight} · {rs(it.price)} each</p>
                <div className="line__controls">
                  <div className="qty qty--small" role="group" aria-label={`Quantity of ${it.name}`}>
                    <button className="icon-btn" onClick={() => setQty(it.id, it.qty - 1)} disabled={it.qty <= 1} aria-label="Decrease quantity"><MinusIcon /></button>
                    <output>{it.qty}</output>
                    <button className="icon-btn" onClick={() => setQty(it.id, it.qty + 1)} disabled={it.qty >= it.stock} aria-label="Increase quantity"><PlusIcon /></button>
                  </div>
                  <button className="link link--danger" onClick={() => remove(it.id)}><TrashIcon width="16" height="16" /> Remove</button>
                </div>
              </div>
              <p className="line__total">{rs(it.price * it.qty)}</p>
            </li>
          ))}
        </ul>
        <Summary>
          <Link to="/checkout" className="btn btn--large btn--block">Go to checkout</Link>
          <Link to="/shop" className="link link--center">Continue shopping</Link>
        </Summary>
      </div>
    </div>
  );
}
