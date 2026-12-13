import { useEffect, useRef, useState } from 'react';
import { rs } from '../api.js';

// Single-series column chart: daily revenue. One hue, thin bars with rounded tops
// anchored to the baseline, recessive grid, hover tooltip and a table fallback.
export function RevenueChart({ days, label: title = 'Daily revenue' }) {
  const [hover, setHover] = useState(null);
  const [asTable, setAsTable] = useState(false);
  const [W, setW] = useState(640);
  const box = useRef(null);
  useEffect(() => {
    if (!box.current) return undefined;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [asTable]);
  const H = 240, L = 44, B = 28, T = 12;

  const max = Math.max(1000, ...days.map((d) => d.revenue));
  const step = niceStep(max / 4);
  const top = Math.ceil(max / step) * step;
  const bw = (W - L) / days.length;
  const every = Math.max(1, Math.ceil(64 / bw));
  const y = (v) => T + (H - T - B) * (1 - v / top);
  const label = (d) => new Date(d.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  if (asTable) {
    return (
      <>
        <button className="link chart__toggle" onClick={() => setAsTable(false)}>Show chart</button>
        <div className="table-wrap"><table className="table"><thead><tr><th>Date</th><th className="num">Orders</th><th className="num">Revenue</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.date}><td>{label(d)}</td><td className="num">{d.orders}</td><td className="num">{rs(d.revenue)}</td></tr>)}</tbody></table></div>
      </>
    );
  }

  return (
    <div className="chart" ref={box}>
      <button className="link chart__toggle" onClick={() => setAsTable(true)}>Show as table</button>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}, ${days.length} days`} onMouseLeave={() => setHover(null)}>
        {[0, 1, 2, 3, 4].map((i) => {
          const v = (top / 4) * i;
          return (
            <g key={i}>
              <line x1={L} x2={W} y1={y(v)} y2={y(v)} className="chart__grid" />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" className="chart__axis">{v >= 1000 ? `${v / 1000}k` : v}</text>
            </g>
          );
        })}
        {days.map((d, i) => {
          const x = L + i * bw;
          const h = H - B - y(d.revenue);
          const w = Math.max(2, Math.min(28, bw * 0.62));
          const cx = x + bw / 2;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex="0" aria-label={`${label(d)}: ${rs(d.revenue)}, ${d.orders} orders`}>
              <rect x={x} y={T} width={bw} height={H - T - B} fill="transparent" />
              {d.revenue > 0 && <path className={`chart__bar ${hover === i ? 'is-on' : ''}`} d={roundTop(cx - w / 2, y(d.revenue), w, h, Math.min(4, h, w / 2))} />}
              {(days.length - 1 - i) % every === 0 &&<text x={cx} y={H - 8} textAnchor="middle" className="chart__axis">{label(d)}</text>}
            </g>
          );
        })}
      </svg>
      {hover !== null && (
        <div className="chart__tip" style={{ left: `${((L + hover * bw + bw / 2) / W) * 100}%` }}>
          <strong>{label(days[hover])}</strong>
          <span>{rs(days[hover].revenue)}</span>
          <span>{days[hover].orders} {days[hover].orders === 1 ? 'order' : 'orders'}</span>
        </div>
      )}
    </div>
  );
}

// Horizontal bars, one hue, direct value labels in text ink.
export function CategoryBars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="hbars">
      {rows.map((r) => (
        <li key={r.category} title={`${r.category}: ${rs(r.value)}`}>
          <span className="hbars__label">{r.category}</span>
          <span className="hbars__track"><span className="hbars__bar" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="hbars__value">{rs(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

// Orders by status: one row per status, status colour plus a text label (never colour alone).
export function StatusBars({ rows, active }) {
  const max = Math.max(1, ...rows.map((r) => r.orders));
  return (
    <ul className="hbars hbars--status">
      {rows.map((r) => (
        <li key={r.status} className={active && active !== r.status ? 'is-dim' : ''} title={`${r.status}: ${r.orders} orders`}>
          <span className="hbars__label"><span className={`dot dot--${r.status.toLowerCase()}`} aria-hidden="true" />{r.status}</span>
          <span className="hbars__track"><span className={`hbars__bar hbars__bar--${r.status.toLowerCase()}`} style={{ width: `${(r.orders / max) * 100}%` }} /></span>
          <span className="hbars__value">{r.orders}</span>
        </li>
      ))}
    </ul>
  );
}

// Two-part share bar (cash vs card) with a legend that repeats the numbers.
export function SplitBar({ rows }) {
  const total = rows.reduce((s, r) => s + r.orders, 0);
  if (!total) return <p className="muted">No orders in this period.</p>;
  return (
    <div className="split">
      <div className="split__bar" role="img" aria-label={rows.map((r) => `${r.payment}: ${r.orders} orders`).join(', ')}>
        {rows.map((r, i) => r.orders > 0 && <span key={r.payment} className={`split__seg split__seg--${i}`} style={{ flexGrow: r.orders }} title={`${r.payment}: ${r.orders}`} />)}
      </div>
      <ul className="split__legend">
        {rows.map((r, i) => (
          <li key={r.payment}><span className={`split__key split__seg--${i}`} aria-hidden="true" />{r.payment}<strong>{Math.round((r.orders / total) * 100)}%</strong><span className="muted">{r.orders} orders</span></li>
        ))}
      </ul>
    </div>
  );
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}
function roundTop(x, y, w, h, r) {
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}
