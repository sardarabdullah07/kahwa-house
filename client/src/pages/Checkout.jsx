import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useProducts } from '../context/ProductsContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import { Summary } from './Cart.jsx';
import { api, rs } from '../api.js';

const CITIES = ['Islamabad', 'Rawalpindi', 'Lahore', 'Karachi', 'Peshawar', 'Abbottabad', 'Multan', 'Faisalabad', 'Quetta', 'Other'];
const EMPTY = { name: '', email: '', phone: '', address: '', city: 'Islamabad' };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 3) e.name = 'Enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter an email like name@example.com.';
  if (!/^(\+92|0)3\d{2}-?\d{7}$/.test(f.phone.replace(/\s/g, ''))) e.phone = 'Enter a mobile number like 0300-1234567.';
  if (f.address.trim().length < 8) e.address = 'Enter your house, street and area.';
  return e;
}

export default function Checkout() {
  const { items, total, clear } = useCart();
  const { reload } = useProducts();
  const toast = useToast();
  const { addOrder } = useSaved();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [payment, setPayment] = useState('Cash on delivery');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');

  if (!items.length) {
    return (
      <div className="wrap empty section">
        <h1>Nothing to check out</h1>
        <p>Your cart is empty. Add some products first.</p>
        <Link to="/shop" className="btn">Browse products</Link>
      </div>
    );
  }

  const field = (key, label, props = {}) => (
    <label className={`field ${errors[key] ? 'field--error' : ''}`}>
      <span>{label}</span>
      <input value={form[key]} onChange={(e) => {
        setForm({ ...form, [key]: e.target.value });
        if (errors[key]) setErrors({ ...errors, [key]: undefined });
      }}
        aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `${key}-err` : undefined} {...props} />
      {errors[key] && <small id={`${key}-err`}>{errors[key]}</small>}
    </label>
  );

  async function placeOrder(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    setServerError('');
    try {
      const order = await api('/orders', {
        method: 'POST',
        body: { customer: form, payment, items: items.map((i) => ({ id: i.id, qty: i.qty })) },
      });
      clear();
      addOrder(order.id);
      reload();
      toast({ title: `Order ${order.id} placed`, text: `Confirmation sent to ${order.customer.email}.`, duration: 7000 });
      navigate(`/order/${order.id}`, { state: { fresh: true } });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap section">
      <h1>Checkout</h1>
      <form className="checkout-grid" onSubmit={placeOrder} noValidate>
        <div className="form">
          <fieldset>
            <legend>Delivery details</legend>
            {field('name', 'Full name', { autoComplete: 'name' })}
            <div className="form__row">
              {field('email', 'Email', { type: 'email', autoComplete: 'email' })}
              {field('phone', 'Mobile number', { type: 'tel', autoComplete: 'tel', placeholder: '0300-1234567' })}
            </div>
            {field('address', 'Address', { autoComplete: 'street-address', placeholder: 'House, street, sector or area' })}
            <label className="field">
              <span>City</span>
              <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })}>
                {CITIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </label>
          </fieldset>
          <fieldset>
            <legend>Payment</legend>
            {['Cash on delivery', 'Card'].map((m) => (
              <label key={m} className={`pay ${payment === m ? 'pay--on' : ''}`}>
                <input type="radio" name="payment" checked={payment === m} onChange={() => setPayment(m)} />
                <span>
                  <strong>{m === 'Card' ? 'Debit or credit card' : m}</strong>
                  <small>{m === 'Card' ? 'Demo store: no card details are collected or charged.' : 'Pay the rider in cash when your parcel arrives.'}</small>
                </span>
              </label>
            ))}
          </fieldset>
          {serverError && <p className="notice notice--error" role="alert">{serverError}</p>}
        </div>
        <Summary>
          <ul className="summary__items">
            {items.map((i) => <li key={i.id}><span>{i.name} × {i.qty}</span><span>{rs(i.price * i.qty)}</span></li>)}
          </ul>
          <button className="btn btn--large btn--block" disabled={busy}>{busy ? <><span className="spinner" aria-hidden="true" /> Placing order…</> : `Place order, ${rs(total)}`}</button>
        </Summary>
      </form>
    </div>
  );
}
