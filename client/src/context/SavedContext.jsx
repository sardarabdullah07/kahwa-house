import { createContext, useContext } from 'react';
import useLocalStorage from '../hooks/useLocalStorage.js';
import { useToast } from './ToastContext.jsx';

const SavedContext = createContext(null);
export const MAX_COMPARE = 4;

// Everything the shopper keeps on this device, each list in its own localStorage key:
// wishlist, products to compare, recently viewed, search history and placed orders.
export function SavedProvider({ children }) {
  const [wishlist, setWishlist] = useLocalStorage('kh-wishlist', []);
  const [compare, setCompare] = useLocalStorage('kh-compare', []);
  const [recent, setRecent] = useLocalStorage('kh-recent', []);
  const [searches, setSearches] = useLocalStorage('kh-searches', []);
  const [myOrders, setMyOrders] = useLocalStorage('kh-my-orders', []);
  const toast = useToast();

  function toggleWish(p) {
    const has = wishlist.includes(p.id);
    setWishlist(has ? wishlist.filter((id) => id !== p.id) : [p.id, ...wishlist]);
    toast({
      title: has ? 'Removed from wishlist' : 'Saved to wishlist',
      text: p.name,
      link: has ? undefined : { to: '/wishlist', label: 'View wishlist' },
    });
  }

  function toggleCompare(p) {
    if (compare.includes(p.id)) return setCompare(compare.filter((id) => id !== p.id));
    if (compare.length >= MAX_COMPARE) {
      toast({ title: 'Compare list is full', text: `You can compare up to ${MAX_COMPARE} products. Remove one first.`, tone: 'warn' });
      return undefined;
    }
    return setCompare([...compare, p.id]);
  }

  const addRecent = (id) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 8));
  const addSearch = (q) => {
    const term = q.trim();
    if (term.length < 2) return;
    setSearches((s) => [term, ...s.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6));
  };
  const removeSearch = (term) => setSearches((s) => s.filter((x) => x !== term));
  const addOrder = (id) => setMyOrders((o) => [id, ...o.filter((x) => x !== id)]);

  return (
    <SavedContext.Provider value={{
      wishlist, toggleWish, clearWishlist: () => setWishlist([]),
      compare, toggleCompare, clearCompare: () => setCompare([]),
      recent, addRecent,
      searches, addSearch, removeSearch, clearSearches: () => setSearches([]),
      myOrders, addOrder,
    }}
    >
      {children}
    </SavedContext.Provider>
  );
}

export const useSaved = () => useContext(SavedContext);
