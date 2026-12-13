// AI chatbot: sends the conversation plus the live product catalogue to Google Gemini.
// If no GEMINI_API_KEY is set (or the API call fails) a small local assistant answers
// from the same catalogue so the store keeps working offline.

const rs = (n) => `Rs. ${Number(n).toLocaleString('en-PK')}`;

function catalogueText(products) {
  return products.map((p) =>
    `- id=${p.id} | ${p.name} | ${p.category} | ${rs(p.price)}${p.compareAt ? ` (was ${rs(p.compareAt)})` : ''}`
    + ` | ${p.weight} | origin: ${p.origin} | caffeine: ${p.caffeine ?? 'n/a'} | rating ${p.rating}`
    + ` | ${p.stock > 0 ? `${p.stock} in stock` : 'OUT OF STOCK'} | notes: ${p.notes.join(', ')} | ${p.description}`,
  ).join('\n');
}

function systemPrompt(products, cart) {
  const cartText = cart?.length
    ? cart.map((c) => `${c.name} × ${c.qty}`).join(', ')
    : 'empty';
  return `You are "Chai Wala", the friendly shopping assistant of Kahwa House, an online tea, spice and teaware store based in Islamabad, Pakistan.

STORE FACTS
- Prices are in Pakistani Rupees (Rs.).
- Shipping: Rs. 250, free on orders of Rs. 3,000 or more.
- Delivery: 1–2 days in Islamabad/Rawalpindi, 3–5 days elsewhere in Pakistan.
- Payment: cash on delivery or debit/credit card.
- Returns: unopened items within 7 days.

CURRENT CATALOGUE (the only products that exist)
${catalogueText(products)}

CUSTOMER'S CART: ${cartText}

RULES
- Answer questions about products, prices, stock, brewing and recommendations using ONLY the catalogue above. Never invent products or prices.
- When you mention or recommend a product, add its tag right after its name, like [[p01]]. The website turns tags into clickable product cards. Recommend at most 3 products.
- You may also answer general questions (tea culture, brewing, health basics, anything else) briefly and helpfully.
- Keep replies short: 2–5 sentences or a short list. Use plain text, no markdown headings or tables.`;
}

export async function askGemini({ messages, products, cart }) {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  if (!key) return null;

  const contents = messages.slice(-12).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content).slice(0, 2000) }],
  }));

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt(products, cart) }] },
        contents,
        generationConfig: { temperature: 0.6, maxOutputTokens: 800 },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini API ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ?? '';
  if (!text) throw new Error('Gemini returned an empty reply');
  return { reply: text.trim(), source: `Gemini (${model})` };
}

// ---------- offline fallback ----------
const has = (q, ...words) => words.some((w) => q.includes(w));

// Rank products by how many question words appear in the name (weighted) or details.
function findProducts(q, products) {
  const words = q.split(/\W+/).filter((w) => w.length > 3);
  const scored = products.map((p) => {
    const name = p.name.toLowerCase();
    const rest = `${p.category} ${p.notes.join(' ')} ${p.origin}`.toLowerCase();
    const score = words.reduce((s, w) => s + (name.includes(w) ? 3 : rest.includes(w) ? 1 : 0), 0);
    return { p, score };
  }).filter((x) => x.score > 0);
  const best = Math.max(0, ...scored.map((x) => x.score));
  return scored.filter((x) => x.score === best).map((x) => x.p);
}

export function localAnswer({ messages, products }) {
  const q = String(messages.at(-1)?.content ?? '').toLowerCase();
  const tag = (p) => `${p.name} [[${p.id}]] at ${rs(p.price)}`;
  // A budget such as "under Rs. 3,000" or "below 1500" limits every suggestion below.
  const budgetMatch = q.match(/(?:under|below|less than|within|upto|up to|max(?:imum)?)\s*(?:rs\.?|pkr)?\s*([\d,]+)/);
  const budget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : 0;
  const inStock = products.filter((p) => p.stock > 0 && (!budget || p.price <= budget));
  const within = budget ? ` under ${rs(budget)}` : '';
  if (budget && !inStock.length) return `We have nothing under ${rs(budget)} right now. Our lowest price is ${rs(Math.min(...products.map((p) => p.price)))}.`;

  if (has(q, 'hello', 'hi ', 'salam', 'assalam') || q.trim() === 'hi')
    return 'Wa alaikum assalam! I can help you find a tea, compare prices or suggest something for a gift. What are you in the mood for?';
  if (has(q, 'shipping', 'delivery', 'deliver'))
    return 'Delivery takes 1–2 days in Islamabad and Rawalpindi and 3–5 days elsewhere in Pakistan. Shipping is Rs. 250, and free on orders of Rs. 3,000 or more.';
  if (has(q, 'payment', 'pay ', 'cash', 'card'))
    return 'You can pay cash on delivery or by debit/credit card at checkout.';
  if (has(q, 'return', 'refund'))
    return 'Unopened items can be returned within 7 days of delivery for a full refund.';
  if (has(q, 'cheap', 'budget', 'lowest', 'affordable')) {
    const list = [...inStock].sort((a, b) => a.price - b.price).slice(0, 3);
    return `Our most affordable picks are ${list.map(tag).join(', ')}.`;
  }
  if (has(q, 'sleep', 'caffeine free', 'no caffeine', 'night', 'relax')) {
    const list = inStock.filter((p) => p.caffeine === 'None' && p.category === 'Kahwa & Herbal');
    return `For a caffeine-free cup try ${list.map(tag).join(' or ')}.`;
  }
  if (has(q, 'gift')) {
    // Gifts: favour kahwa, spices and teaware, then the best rated.
    const giftable = (p) => (/Kahwa|Teaware|Spices/.test(p.category) ? 1 : 0);
    const list = [...inStock].sort((a, b) => giftable(b) - giftable(a) || b.rating - a.rating).slice(0, 3);
    return `For a gift${within} I would pick ${list.map(tag).join(', ')}.`;
  }
  if (has(q, 'recommend', 'suggest', 'best', 'popular') || budget) {
    const list = [...inStock].sort((a, b) => b.sold - a.sold).slice(0, 3);
    return `Our customers' favourites${within} are ${list.map(tag).join(', ')}.`;
  }
  const matches = findProducts(q, products).slice(0, 3);
  if (matches.length) {
    if (has(q, 'price', 'cost', 'how much', 'rs'))
      return matches.map((p) => `${p.name} [[${p.id}]] costs ${rs(p.price)} for ${p.weight}${p.stock ? '' : ' (currently out of stock)'}.`).join(' ');
    return matches.map((p) => `${p.name} [[${p.id}]] (${rs(p.price)}): ${p.description}`).join('\n');
  }
  return 'I can answer questions about our teas, spices and teaware, prices, delivery and payment. Add a GEMINI_API_KEY to the server .env file to let me answer general questions too.';
}
