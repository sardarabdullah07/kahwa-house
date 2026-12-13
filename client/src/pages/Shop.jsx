import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext.jsx';
import { useSaved } from '../context/SavedContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Pagination, { paginate } from '../components/Pagination.jsx';
import { CardSkeletons, ErrorState } from '../components/Feedback.jsx';
import useLocalStorage from '../hooks/useLocalStorage.js';
import useDebounce from '../hooks/useDebounce.js';
import { CATEGORIES } from '../api.js';
import { searchProducts, suggestion, SEARCH_FIELDS } from '../search.js';
import { CloseIcon, FilterIcon } from '../components/Icons.jsx';

const SORTS = {
  relevance: ['Best match', null],
  featured: ['Featured', (a, b) => Number(b.featured) - Number(a.featured) || b.sold - a.sold],
  popular: ['Best selling', (a, b) => b.sold - a.sold],
  'price-asc': ['Price: low to high', (a, b) => a.price - b.price],
  'price-desc': ['Price: high to low', (a, b) => b.price - a.price],
  rating: ['Top rated', (a, b) => b.rating - a.rating],
  newest: ['Newest', (a, b) => new Date(b.createdAt) - new Date(a.createdAt)],
  name: ['Name: A to Z', (a, b) => a.name.localeCompare(b.name)],
};
const CAFFEINE = ['None', 'Low', 'Medium', 'High'];
const PER_PAGE = [8, 12, 24];

export default function Shop() {
  const { products, loading, error, reload } = useProducts();
  const { addSearch } = useSaved();
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const [perPage, setPerPage] = useLocalStorage('kh-per-page', 8);

  const q = params.get('q') ?? '';
  const scope = SEARCH_FIELDS[params.get('in')] ? params.get('in') : 'all';
  const cats = (params.get('category') ?? '').split(',').filter((c) => CATEGORIES.includes(c));
  const min = Number(params.get('min')) || 0;
  const max = Number(params.get('max')) || 0;
  const rating = Number(params.get('rating')) || 0;
  const caffeine = params.get('caffeine') ?? '';
  const inStock = params.get('stock') === '1';
  const onSale = params.get('sale') === '1';
  const page = Number(params.get('page')) || 1;
  const sortKey = SORTS[params.get('sort')] ? params.get('sort') : (q ? 'relevance' : 'featured');
  const term = useDebounce(q, 200);

  // Changing any filter goes back to page 1.
  function set(changes, keepPage = false) {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value === '' || value === false || value === null || value === 0) next.delete(key); else next.set(key, value === true ? '1' : value);
    });
    if (!keepPage) next.delete('page');
    setParams(next, { replace: !('page' in changes) });
  }
  const toggleCat = (c) => set({ category: (cats.includes(c) ? cats.filter((x) => x !== c) : [...cats, c]).join(',') });

  const list = useMemo(() => {
    const found = term.trim() ? searchProducts(products, term, scope) : products;
    const filtered = found
      .filter((p) => !cats.length || cats.includes(p.category))
      .filter((p) => !min || p.price >= min)
      .filter((p) => !max || p.price <= max)
      .filter((p) => !rating || (p.rating || 0) >= rating)
      .filter((p) => !caffeine || p.caffeine === caffeine)
      .filter((p) => !inStock || p.stock > 0)
      .filter((p) => !onSale || p.compareAt);
    const cmp = SORTS[sortKey][1];
    return cmp ? [...filtered].sort(cmp) : filtered;
  }, [products, term, scope, cats.join(), min, max, rating, caffeine, inStock, onSale, sortKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const view = paginate(list, page, perPage);
  const hint = !loading && term && list.length === 0 ? suggestion(products, term) : '';
  const chips = [
    q && [`“${q}”${scope !== 'all' ? ` in ${SEARCH_FIELDS[scope].toLowerCase()}` : ''}`, { q: '', in: '' }],
    ...cats.map((c) => [c, { category: cats.filter((x) => x !== c).join(',') }]),
    min && [`From Rs. ${min.toLocaleString('en-PK')}`, { min: '' }],
    max && [`Up to Rs. ${max.toLocaleString('en-PK')}`, { max: '' }],
    rating && [`${rating}+ stars`, { rating: '' }],
    caffeine && [caffeine === 'None' ? 'Caffeine free' : `${caffeine} caffeine`, { caffeine: '' }],
    inStock && ['In stock', { stock: '' }],
    onSale && ['On sale', { sale: '' }],
  ].filter(Boolean);
  const priceError = min && max && min > max ? 'The minimum price is higher than the maximum.' : '';
  const goPage = (n) => { set({ page: n === 1 ? '' : n }, true); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div className="wrap shop">
      <div className="shop__head">
        <div>
          <h1>{cats.length === 1 && !q ? cats[0] : (q ? `Results for “${q}”` : 'All products')}</h1>
          <p className="muted" aria-live="polite">
            {loading ? 'Loading products…' : list.length ? `Showing ${view.from}–${view.to} of ${list.length} products` : 'No products found'}
          </p>
        </div>
        <div className="shop__tools">
          <button className="btn btn--ghost shop__filter-btn" onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters}>
            <FilterIcon /> Filters{chips.length ? ` (${chips.length})` : ''}
          </button>
          <label className="field field--inline">
            <span>Sort by</span>
            <select value={sortKey} onChange={(e) => set({ sort: e.target.value === (q ? 'relevance' : 'featured') ? '' : e.target.value })}>
              {Object.entries(SORTS).filter(([k]) => q || k !== 'relevance').map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="active-filters" aria-label="Active filters">
          {chips.map(([label, change]) => (
            <button key={label} className="filter-chip" onClick={() => set(change)} aria-label={`Remove filter ${label}`}>{label} <CloseIcon width="14" height="14" /></button>
          ))}
          <button className="link" onClick={() => setParams({}, { replace: true })}>Clear all</button>
        </div>
      )}

      <div className="shop__layout">
        <aside className={`filters ${showFilters ? 'filters--open' : ''}`} aria-label="Filters">
          <div className="filters__group">
            <label className="field">
              <span>Search</span>
              <input type="search" value={q} placeholder="e.g. saffron or green"
                onChange={(e) => set({ q: e.target.value })} onBlur={() => addSearch(q)} onKeyDown={(e) => e.key === 'Enter' && addSearch(q)} />
            </label>
            <label className="field">
              <span>Search in</span>
              <select value={scope} onChange={(e) => set({ in: e.target.value === 'all' ? '' : e.target.value })}>
                {Object.entries(SEARCH_FIELDS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
            <details className="tips">
              <summary>Search tips</summary>
              <p>Use quotes for an exact phrase (<code>"pink tea"</code>), a minus sign to leave words out (<code>-cup</code>). Small spelling mistakes are matched too.</p>
            </details>
          </div>

          <fieldset className="field">
            <legend>Category</legend>
            {CATEGORIES.map((c) => (
              <label key={c} className="check">
                <input type="checkbox" checked={cats.includes(c)} onChange={() => toggleCat(c)} /> {c}
                <span className="muted">{products.filter((p) => p.category === c).length}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className={`field ${priceError ? 'field--error' : ''}`}>
            <legend>Price (Rs.)</legend>
            <div className="range-pair">
              <label><span className="sr-only">Minimum price</span><input type="number" min="0" step="100" placeholder="Min" value={min || ''} onChange={(e) => set({ min: Math.max(0, Number(e.target.value)) || '' })} /></label>
              <span aria-hidden="true">to</span>
              <label><span className="sr-only">Maximum price</span><input type="number" min="0" step="100" placeholder="Max" value={max || ''} onChange={(e) => set({ max: Math.max(0, Number(e.target.value)) || '' })} /></label>
            </div>
            {priceError && <small role="alert">{priceError}</small>}
          </fieldset>

          <fieldset className="field">
            <legend>Customer rating</legend>
            <div className="seg seg--full">
              {[0, 4, 4.5].map((r) => (
                <button key={r} className={rating === r ? 'is-on' : ''} aria-pressed={rating === r} onClick={() => set({ rating: r })}>{r ? `${r}+ ★` : 'Any'}</button>
              ))}
            </div>
          </fieldset>

          <label className="field">
            <span>Caffeine</span>
            <select value={caffeine} onChange={(e) => set({ caffeine: e.target.value })}>
              <option value="">Any</option>
              {CAFFEINE.map((c) => <option key={c} value={c}>{c === 'None' ? 'Caffeine free' : c}</option>)}
            </select>
          </label>

          <label className="check"><input type="checkbox" checked={inStock} onChange={(e) => set({ stock: e.target.checked })} /> In stock only</label>
          <label className="check"><input type="checkbox" checked={onSale} onChange={(e) => set({ sale: e.target.checked })} /> On sale</label>
        </aside>

        <section aria-label="Products">
          {error ? <ErrorState title="Products could not be loaded" message={error} onRetry={reload} />
            : loading ? <CardSkeletons count={perPage} />
              : list.length === 0 ? (
                <div className="empty">
                  <h2>No products match these filters</h2>
                  {hint ? <p>Did you mean <button className="link" onClick={() => set({ q: hint })}>{hint}</button>?</p>
                    : <p>Try a different search word or remove a filter.</p>}
                  <button className="btn" onClick={() => setParams({}, { replace: true })}>Clear all filters</button>
                </div>
              ) : (
                <>
                  <div className="grid grid--shop" key={`${view.page}-${sortKey}`}>
                    {view.items.map((p) => <ProductCard key={p.id} product={p} query={term} />)}
                  </div>
                  <div className="shop__foot">
                    <Pagination page={view.page} total={view.total} onChange={goPage} label="Product pages" />
                    <label className="field field--inline">
                      <span>Per page</span>
                      <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); set({ page: '' }, true); }}>
                        {PER_PAGE.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
                  </div>
                </>
              )}
        </section>
      </div>
    </div>
  );
}
