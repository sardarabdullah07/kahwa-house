import { ChevronIcon } from './Icons.jsx';

// Page numbers with first/last pages always shown and gaps collapsed: 1 … 4 5 6 … 12
function pages(current, total) {
  const set = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const list = [...set].sort((a, b) => a - b);
  return list.flatMap((n, i) => (i && n - list[i - 1] > 1 ? ['gap', n] : [n]));
}

export function paginate(list, page, size) {
  const total = Math.max(1, Math.ceil(list.length / size));
  const current = Math.min(Math.max(1, page), total);
  return { items: list.slice((current - 1) * size, current * size), page: current, total, from: list.length ? (current - 1) * size + 1 : 0, to: Math.min(current * size, list.length) };
}

export default function Pagination({ page, total, onChange, label = 'Pages' }) {
  if (total <= 1) return null;
  return (
    <nav className="pager" aria-label={label}>
      <button className="pager__btn" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Previous page">
        <ChevronIcon dir="left" width="18" height="18" /> <span>Previous</span>
      </button>
      <ol>
        {pages(page, total).map((n, i) => (n === 'gap'
          ? <li key={`g${i}`} className="pager__gap" aria-hidden="true">…</li>
          : (
            <li key={n}>
              <button className={`pager__num ${n === page ? 'is-on' : ''}`} onClick={() => onChange(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`}>{n}</button>
            </li>
          )))}
      </ol>
      <button className="pager__btn" onClick={() => onChange(page + 1)} disabled={page === total} aria-label="Next page">
        <span>Next</span> <ChevronIcon width="18" height="18" />
      </button>
    </nav>
  );
}
