// Product search used by the header suggestions and the shop page.
// Supports several words (all must match), "exact phrases", -excluded words,
// a choice of fields, relevance ranking and small typos ("kahwah", "safron").

export const SEARCH_FIELDS = {
  all: 'Everything',
  name: 'Product name',
  origin: 'Origin',
  notes: 'Tasting notes',
  description: 'Description',
};
const WEIGHTS = { name: 6, category: 3, origin: 2, notes: 2, description: 1 };

function fieldsOf(p, scope) {
  const all = {
    name: p.name, category: p.category, origin: p.origin || '',
    notes: (p.notes || []).join(' '), description: p.description || '',
  };
  if (scope && scope !== 'all') return { [scope]: all[scope] };
  return all;
}

// Levenshtein distance, stopping early once it is over `max`.
function distance(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
const tokens = (s) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const allowed = (w) => (w.length >= 7 ? 2 : w.length >= 4 ? 1 : 0);

export function parseQuery(q) {
  const phrases = [...q.matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase().trim()).filter(Boolean);
  const rest = q.replace(/"[^"]*"/g, ' ').split(/\s+/).filter(Boolean);
  return {
    phrases,
    words: rest.filter((w) => !w.startsWith('-')).map((w) => w.toLowerCase()),
    excluded: rest.filter((w) => w.startsWith('-') && w.length > 1).map((w) => w.slice(1).toLowerCase()),
  };
}

// 0 = no match; higher = more relevant.
export function score(p, query, scope = 'all') {
  const { phrases, words, excluded } = typeof query === 'string' ? parseQuery(query) : query;
  if (!phrases.length && !words.length && !excluded.length) return 1;
  const fields = fieldsOf(p, scope);
  const text = Object.values(fields).join(' ').toLowerCase();
  if (excluded.some((w) => text.includes(w))) return 0;
  let total = 0;
  for (const ph of phrases) {
    const hits = Object.entries(fields).filter(([, v]) => v.toLowerCase().includes(ph));
    if (!hits.length) return 0;
    total += Math.max(...hits.map(([k]) => WEIGHTS[k])) * 2;
  }
  for (const w of words) {
    let best = 0;
    for (const [k, v] of Object.entries(fields)) {
      const low = v.toLowerCase();
      if (low.includes(w)) best = Math.max(best, WEIGHTS[k] * (tokens(low).includes(w) ? 1.5 : 1));
      else if (allowed(w) && tokens(low).some((t) => distance(w, t, allowed(w)) <= allowed(w))) best = Math.max(best, WEIGHTS[k] * 0.6);
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

export function searchProducts(products, q, scope = 'all') {
  const parsed = parseQuery(q);
  return products
    .map((p) => ({ p, s: score(p, parsed, scope) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.p);
}

// For an empty result: the closest word from product names, as a "Did you mean" hint.
export function suggestion(products, q) {
  const { words } = parseQuery(q);
  if (!words.length) return '';
  const vocab = [...new Set(products.flatMap((p) => tokens(`${p.name} ${p.origin || ''}`)))].filter((t) => t.length > 2);
  const fixed = words.map((w) => {
    let best = w; let d = 3;
    vocab.forEach((t) => { const x = distance(w, t, 2); if (x < d) { d = x; best = t; } });
    return best;
  });
  const out = fixed.join(' ');
  return out !== words.join(' ') ? out : '';
}
