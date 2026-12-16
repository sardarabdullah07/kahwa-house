import { Link } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { ArrowIcon, CashIcon, ReturnIcon, ShieldIcon, TruckIcon } from '../components/Icons.jsx';
import { CATEGORIES, asset, rs } from '../api.js';

const BREW = [
  ['Boil', 'Bring 4 cups of water to a boil with 2 crushed cardamom pods and a small cinnamon stick.'],
  ['Steep', 'Add 2 teaspoons of Kashmiri Kahwa and 4 saffron threads. Simmer gently for 3 minutes.'],
  ['Sweeten', 'Stir in honey or sugar to taste, then strain into cups.'],
  ['Serve', 'Top each cup with crushed almonds and serve hot.'],
];

const PROMISES = [
  [TruckIcon, 'Free delivery over Rs. 3,000', '1–2 days in Islamabad and Rawalpindi'],
  [CashIcon, 'Cash on delivery', 'Or pay by debit or credit card'],
  [ReturnIcon, '7-day returns', 'On any unopened item'],
  [ShieldIcon, 'Packed fresh to order', 'Sealed by hand in Islamabad'],
];

export default function Home() {
  const { products, loading, error } = useProducts();
  const best = [...products].sort((a, b) => b.sold - a.sold).slice(0, 4);
  const fresh = products.filter((p) => p.compareAt && p.stock > 0).slice(0, 4);

  return (
    <>
      <section className="hero">
        <img className="hero__img" src={asset('/images/hero.webp')} alt="" width="2000" height="1100" fetchpriority="high" />
        <div className="wrap hero__inner">
          <h1>Tea from the valleys, packed by hand in Islamabad</h1>
          <p>Kashmiri kahwa, pink-tea leaves, strong doodh patti and whole spices, delivered across Pakistan.</p>
          <div className="hero__actions">
            <Link to="/shop" className="btn btn--light btn--large">Shop all products</Link>
            <Link to="/shop?category=Kahwa%20%26%20Herbal" className="btn btn--outline-light btn--large">Explore kahwa</Link>
          </div>
        </div>
      </section>

      <section className="promises" aria-label="Why shop with us">
        <ul className="wrap promises__list">
          {PROMISES.map(([Icon, title, text]) => (
            <li key={title}>
              <Icon width="26" height="26" />
              <span><strong>{title}</strong><small>{text}</small></span>
            </li>
          ))}
        </ul>
      </section>

      {error && <p className="wrap notice notice--error">{error}</p>}

      <section className="wrap section">
        <div className="section__head">
          <h2>Shop by category</h2>
          <Link to="/shop" className="link link--arrow">View all products <ArrowIcon width="16" height="16" /></Link>
        </div>
        <ul className="cats">
          {CATEGORIES.map((c) => {
            const list = products.filter((p) => p.category === c);
            const cover = list.find((p) => p.featured) ?? list[0];
            return (
              <li key={c}>
                <Link to={`/shop?category=${encodeURIComponent(c)}`} className="cat">
                  {cover?.image && <img src={asset(cover.image)} alt="" loading="lazy" width="900" height="900" />}
                  <span className="cat__label">
                    <strong>{c}</strong>
                    <small>{list.length} {list.length === 1 ? 'product' : 'products'}</small>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="wrap section section--tight">
        <div className="section__head">
          <h2>Best sellers</h2>
          <Link to="/shop?sort=popular" className="link link--arrow">Shop best sellers <ArrowIcon width="16" height="16" /></Link>
        </div>
        {loading ? <p className="muted">Loading products…</p> : (
          <div className="grid">{best.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        )}
      </section>

      <section className="feature">
        <div className="wrap feature__grid">
          <img className="feature__img" src={asset('/images/brew.webp')} alt="Green tea being poured from a teapot into a cup" loading="lazy" width="1400" height="1050" />
          <div className="feature__copy">
            <h2>How to brew Kashmiri Kahwa</h2>
            <p>Four cups in about ten minutes. Everything you need is in our kahwa, saffron, cardamom and cinnamon.</p>
            <ol className="steps">
              {BREW.map(([t, d]) => (
                <li key={t}><strong>{t}</strong><span>{d}</span></li>
              ))}
            </ol>
            <Link to="/product/p01" className="btn">Shop Kashmiri Kahwa</Link>
          </div>
        </div>
      </section>

      {fresh.length > 0 && (
        <section className="wrap section">
          <div className="section__head">
            <h2>On sale this week</h2>
            <Link to="/shop?sale=1" className="link link--arrow">See all offers <ArrowIcon width="16" height="16" /></Link>
          </div>
          <div className="grid">{fresh.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}

      <section className="wrap assist">
        <div>
          <h2>Not sure what to choose?</h2>
          <p>Ask Chai Wala, our AI assistant, for a recommendation, a price or brewing advice. Use the chat button in the corner of any page.</p>
        </div>
        <p className="assist__eg">Try “Suggest a gift under {rs(3000)}”</p>
      </section>
    </>
  );
}
