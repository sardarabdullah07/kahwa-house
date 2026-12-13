import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import { BagIcon, MenuIcon, CloseIcon, UserIcon, HeartIcon, BoxIcon } from './Icons.jsx';
import SearchBox from './SearchBox.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import { CATEGORIES } from '../api.js';

export function Header() {
  const { count } = useCart();
  const { wishlist } = useSaved();
  const [open, setOpen] = useState(false);
  const { pathname, search } = useLocation();
  const onShop = pathname === '/shop';
  const current = new URLSearchParams(search).get('category');
  const link = (to, label, active) => (
    <Link key={label} to={to} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} onClick={() => setOpen(false)}>{label}</Link>
  );

  return (
    <>
      <p className="promo">Free delivery across Pakistan on orders over Rs. 3,000</p>
      <header className="header">
        <div className="header__bar wrap">
          <button className="icon-btn header__menu" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
          <Link to="/" className="logo" onClick={() => setOpen(false)}>Kahwa House</Link>
          <nav className={`nav ${open ? 'nav--open' : ''}`} aria-label="Main">
            {link('/shop', 'Shop all', onShop && !current)}
            {CATEGORIES.map((c) => link(`/shop?category=${encodeURIComponent(c)}`, c, onShop && current === c))}
          </nav>
          <div className="header__tools">
            <SearchBox onDone={() => setOpen(false)} />
            <ThemeToggle />
            <Link to="/orders" className="icon-btn hide-tab" aria-label="Order history" title="Order history"><BoxIcon /></Link>
            <Link to="/wishlist" className="icon-btn cart-link" aria-label={`Wishlist, ${wishlist.length} saved`} title="Wishlist">
              <HeartIcon />
              {wishlist.length > 0 && <span className="cart-link__count" key={wishlist.length}>{wishlist.length}</span>}
            </Link>
            <Link to="/admin" className="icon-btn hide-md" aria-label="Admin dashboard" title="Admin dashboard"><UserIcon /></Link>
            <Link to="/cart" className="icon-btn cart-link" aria-label={`Cart, ${count} items`} title="Cart">
              <BagIcon />
              {count > 0 && <span className="cart-link__count" key={count}>{count}</span>}
            </Link>
          </div>
        </div>
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div>
          <p className="logo logo--footer">Kahwa House</p>
          <p>Loose teas, whole spices and teaware, packed by hand in Islamabad and delivered across Pakistan.</p>
        </div>
        <div>
          <h4>Shop</h4>
          <Link to="/shop">All products</Link>
          {CATEGORIES.map((c) => <Link key={c} to={`/shop?category=${encodeURIComponent(c)}`}>{c}</Link>)}
        </div>
        <div>
          <h4>Customer care</h4>
          <p>Delivery in 1–2 days in Islamabad and Rawalpindi, 3–5 days elsewhere.</p>
          <p>Cash on delivery or card.</p>
          <p>Unopened items can be returned within 7 days.</p>
        </div>
        <div>
          <h4>Store</h4>
          <Link to="/cart">Your cart</Link>
          <Link to="/wishlist">Wishlist</Link>
          <Link to="/compare">Compare products</Link>
          <Link to="/orders">Order history</Link>
          <Link to="/admin">Admin dashboard</Link>
        </div>
      </div>
      <div className="wrap footer__small">
        <span>Web Systems and Techniques, Assignment 4. Built with React, Express and the Gemini API.</span>
        <span>Photos from Pexels.</span>
      </div>
    </footer>
  );
}
