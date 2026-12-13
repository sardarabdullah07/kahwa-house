import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { readStorage, writeStorage } from '../api.js';
import { useProducts } from './ProductsContext.jsx';
import { useToast } from './ToastContext.jsx';

const CartContext = createContext(null);
export const FREE_SHIPPING_AT = 3000;
export const SHIPPING_FEE = 250;

export function CartProvider({ children }) {
  const [lines, setLines] = useState(() => readStorage('kh-cart', [])); // [{id, qty}]
  const { products } = useProducts();
  const toast = useToast();

  useEffect(() => writeStorage('kh-cart', lines), [lines]);

  // Join cart lines with live product data; drop lines whose product was deleted.
  const items = useMemo(() => lines
    .map((l) => {
      const p = products.find((x) => x.id === l.id);
      return p ? { ...p, qty: Math.min(l.qty, Math.max(p.stock, 0)) } : null;
    })
    .filter((x) => x && x.qty > 0), [lines, products]);

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_AT ? 0 : SHIPPING_FEE;
  const count = items.reduce((s, it) => s + it.qty, 0);

  function add(product, qty = 1) {
    const current = lines.find((l) => l.id === product.id)?.qty ?? 0;
    if (current + qty > product.stock) {
      toast({ title: 'Not enough stock', text: `Only ${product.stock} of ${product.name} available.`, tone: 'warn' });
      return;
    }
    setLines((prev) => (prev.some((l) => l.id === product.id)
      ? prev.map((l) => (l.id === product.id ? { ...l, qty: l.qty + qty } : l))
      : [...prev, { id: product.id, qty }]));
    toast({ title: 'Added to cart', text: `${product.name} × ${qty}`, link: { to: '/cart', label: 'View cart' } });
  }
  const setQty = (id, qty) => setLines((prev) => prev.map((l) => (l.id === id ? { ...l, qty: Math.max(1, qty) } : l)));
  const remove = (id) => setLines((prev) => prev.filter((l) => l.id !== id));
  const clear = () => setLines([]);

  return (
    <CartContext.Provider value={{ items, count, subtotal, shipping, total: subtotal + shipping, add, setQty, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
