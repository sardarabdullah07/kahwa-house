import { Link } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { CardSkeletons } from '../components/Feedback.jsx';
import { rs } from '../api.js';

export default function Wishlist() {
  const { products, loading } = useProducts();
  const { wishlist, clearWishlist } = useSaved();
  const { add } = useCart();
  const list = wishlist.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  const available = list.filter((p) => p.stock > 0);
  const value = available.reduce((s, p) => s + p.price, 0);

  return (
    <div className="wrap section">
      <div className="page-head">
        <div>
          <h1>Your wishlist</h1>
          <p className="muted">{list.length ? `${list.length} saved ${list.length === 1 ? 'product' : 'products'}, kept on this device.` : 'Products you save appear here.'}</p>
        </div>
        {list.length > 0 && (
          <div className="page-head__tools">
            <button className="btn btn--ghost" onClick={() => window.confirm('Remove every product from your wishlist?') && clearWishlist()}>Clear wishlist</button>
            <button className="btn" disabled={!available.length} onClick={() => available.forEach((p) => add(p))}>
              Add {available.length} to cart, {rs(value)}
            </button>
          </div>
        )}
      </div>
      {loading ? <CardSkeletons count={4} /> : list.length === 0 ? (
        <div className="empty">
          <h2>Nothing saved yet</h2>
          <p>Tap the heart on any product to keep it here for later.</p>
          <Link to="/shop" className="btn">Browse products</Link>
        </div>
      ) : <div className="grid grid--shop">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>}
    </div>
  );
}
