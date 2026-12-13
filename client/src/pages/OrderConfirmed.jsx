import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, rs } from '../api.js';
import { CheckIcon } from '../components/Icons.jsx';

export default function OrderConfirmed() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/orders/${id}`).then(setOrder).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="wrap empty section"><h1>Order not found</h1><p>{error}</p><Link to="/" className="btn">Back to the store</Link></div>;
  if (!order) return <p className="wrap section muted">Loading your order…</p>;

  return (
    <div className="wrap section confirm">
      <div className="confirm__head">
        <span className="confirm__tick"><CheckIcon width="28" height="28" /></span>
        <div>
          <h1>Thank you, your order is placed</h1>
          <p className="lede">Order <strong>{order.id}</strong> · {rs(order.total)} · arriving {order.confirmation?.eta}</p>
        </div>
      </div>

      <div className="confirm__grid">
        <section className="email" aria-label="Confirmation message">
          <p className="email__meta">
            <span>Sent automatically to <strong>{order.customer.email}</strong></span>
            <span>{new Date(order.confirmation?.sentAt ?? order.createdAt).toLocaleString('en-GB')}</span>
          </p>
          <h2>{order.confirmation?.subject}</h2>
          <pre className="email__body">{order.confirmation?.body}</pre>
        </section>

        <aside className="summary">
          <h2>Order details</h2>
          <ul className="summary__items">
            {order.items.map((i) => <li key={i.id}><span>{i.name} × {i.qty}</span><span>{rs(i.price * i.qty)}</span></li>)}
          </ul>
          <dl>
            <div><dt>Shipping</dt><dd>{order.shipping ? rs(order.shipping) : 'Free'}</dd></div>
            <div className="summary__total"><dt>Total</dt><dd>{rs(order.total)}</dd></div>
            <div><dt>Payment</dt><dd>{order.payment}</dd></div>
            <div><dt>Status</dt><dd><span className={`status status--${order.status.toLowerCase()}`}>{order.status}</span></dd></div>
          </dl>
          <Link to="/shop" className="btn btn--block">Continue shopping</Link>
        </aside>
      </div>
    </div>
  );
}
