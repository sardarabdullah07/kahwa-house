import { useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import useDebounce from '../hooks/useDebounce.js';
import { searchProducts } from '../search.js';
import { rs } from '../api.js';
import ProductArt from './ProductArt.jsx';
import Highlight from './Highlight.jsx';
import { ClockIcon, CloseIcon, SearchIcon } from './Icons.jsx';

// Header search with live product suggestions, keyboard navigation and recent searches.
export default function SearchBox({ onDone }) {
  const { products } = useProducts();
  const { searches, addSearch, removeSearch, clearSearches } = useSaved();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const navigate = useNavigate();
  const box = useRef(null);
  const id = useId();
  const term = useDebounce(q, 150);

  const matches = useMemo(() => (term.trim().length > 1 ? searchProducts(products, term).slice(0, 5) : []), [products, term]);
  const showRecent = !q.trim() && searches.length > 0;
  const options = showRecent ? searches.map((s) => ({ type: 'recent', s })) : matches.map((p) => ({ type: 'product', p }));

  function go(text) {
    const t = text.trim();
    if (t) addSearch(t);
    navigate(t ? `/shop?q=${encodeURIComponent(t)}` : '/shop');
    setOpen(false); setQ(''); onDone?.();
  }
  function pick(o) {
    if (o.type === 'recent') return go(o.s);
    addSearch(q);
    navigate(`/product/${o.p.id}`);
    setOpen(false); setQ(''); onDone?.();
    return undefined;
  }
  function onKey(e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(options.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === 'Escape') { setOpen(false); setActive(-1); }
    else if (e.key === 'Enter' && active >= 0 && options[active]) { e.preventDefault(); pick(options[active]); }
  }

  const expanded = open && (options.length > 0 || term.trim().length > 1);
  return (
    <form className="search" role="search" ref={box}
      onSubmit={(e) => { e.preventDefault(); go(q); }}
      onBlur={(e) => { if (!box.current.contains(e.relatedTarget)) setOpen(false); }}>
      <label htmlFor={`${id}-q`} className="sr-only">Search products</label>
      <SearchIcon />
      <input id={`${id}-q`} type="search" placeholder="Search products" value={q} autoComplete="off"
        role="combobox" aria-expanded={expanded} aria-controls={`${id}-list`} aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
        onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onKeyDown={onKey}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }} />
      {expanded && (
        <div className="suggest" id={`${id}-list`}>
          {showRecent && (
            <div className="suggest__head">
              <span>Recent searches</span>
              <button type="button" className="link" onClick={clearSearches}>Clear history</button>
            </div>
          )}
          <ul role="listbox" aria-label={showRecent ? 'Recent searches' : 'Matching products'}>
            {options.map((o, i) => (
              <li key={o.type === 'recent' ? o.s : o.p.id} id={`${id}-o${i}`} role="option" aria-selected={i === active}
                className={`suggest__item ${i === active ? 'is-on' : ''}`}
                onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)} onMouseEnter={() => setActive(i)}>
                {o.type === 'recent' ? (
                  <>
                    <ClockIcon width="16" height="16" /> <span className="suggest__text">{o.s}</span>
                    <button type="button" className="icon-btn suggest__x" aria-label={`Remove ${o.s} from history`}
                      onClick={(e) => { e.stopPropagation(); removeSearch(o.s); }}><CloseIcon width="14" height="14" /></button>
                  </>
                ) : (
                  <>
                    <span className="suggest__art"><ProductArt product={o.p} /></span>
                    <span className="suggest__text"><span><Highlight text={o.p.name} query={term} /></span><small>{o.p.category}</small></span>
                    <span className="suggest__price">{rs(o.p.price)}</span>
                  </>
                )}
              </li>
            ))}
          </ul>
          {!showRecent && (matches.length === 0
            ? <p className="suggest__empty">No products match “{term}”. Press Enter to search the whole shop.</p>
            : <button type="button" className="suggest__all" onMouseDown={(e) => e.preventDefault()} onClick={() => go(q)}>See all results for “{q.trim()}”</button>)}
        </div>
      )}
    </form>
  );
}
