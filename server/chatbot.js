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

  // ---- small talk ----
  const word = (re) => re.test(q);
  if (word(/\b(assalam|salam|aoa|asalam)/))
    return 'Wa alaikum assalam! I am Chai Wala, the Kahwa House assistant. Ask me for a tea suggestion, a price, a gift idea or how to brew something.';
  if (word(/\b(hi+|hello|hey|hiya|good (morning|afternoon|evening))\b/))
    return 'Hi there! I am Chai Wala, the Kahwa House assistant. I can suggest a tea, tell you prices, help with a gift or explain how to brew kahwa or pink tea. What would you like?';
  if (word(/how are you|how r u|kaise ho|kya haal/))
    return 'I am doing well, thank you, and ready for a cup of kahwa! How can I help you today?';
  if (word(/\b(who|what) are you\b|your name|are you (a )?(bot|human|ai)/))
    return 'I am Chai Wala, the shopping assistant of Kahwa House, an online tea, spice and teaware store in Islamabad. I know every product in our shop and can help you choose.';
  if (word(/\b(thanks|thank you|thx|shukriya|jazakallah)\b/))
    return 'You are welcome! Enjoy your chai. Ask me anytime if you need anything else.';
  if (word(/\b(bye|goodbye|khuda hafiz|allah hafiz|see you)\b/))
    return 'Khuda hafiz! Thank you for visiting Kahwa House.';
  if (/^(ok|okay|k|yes|no|hmm+|nice|great|cool|good)[.!]*$/.test(q.trim()))
    return 'Alright! If you like, I can suggest a tea for you, for example something caffeine free for the evening or a strong doodh patti for the morning.';
  if (word(/\b(where are you|location|located|address|contact|phone|email|timing|open|hours)\b/))
    return 'Kahwa House is an online store based in Islamabad. You can order any time, 24/7, and we deliver across Pakistan.';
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
  // ---- tea knowledge ----
  if (word(/how (do|to|can) (i |you |we )?(make|brew|prepare)|recipe|brew/)) {
    if (word(/pink|noon|kashmiri chai/))
      return 'Pink tea (noon chai): boil 2 teaspoons of Noon Chai Pink Tea Leaves [[p02]] with a pinch of baking soda in 2 cups of water for about 20 minutes, then add cold water and whisk until it turns deep red. Add milk, a pinch of salt or sugar, and it turns pink. Top with crushed pistachios.';
    if (word(/masala|chai/) && !word(/kahwa/))
      return 'Masala chai: boil 1 cup water with 2 crushed Green Cardamom Pods [[p12]] and a small piece of Ceylon Cinnamon [[p13]], add 2 teaspoons of Masala Chai Blend [[p06]], then 1 cup milk and sugar. Simmer 3 to 4 minutes and strain.';
    if (word(/green|jasmine/))
      return 'Green tea: use water that is hot but not boiling (about 80°C). Steep 1 teaspoon per cup for 2 to 3 minutes; longer makes it bitter. Try Swat Valley Green [[p03]] or Jasmine Pearl Green [[p04]].';
    if (word(/black|doodh|earl|darjeeling/))
      return 'Black tea: use boiling water and steep 1 teaspoon per cup for 3 to 5 minutes. For doodh patti, boil the leaves straight in milk and water. Peshawari Doodh Patti Blend [[p05]] is made for that.';
    return 'Kashmiri Kahwa: boil 4 cups of water with 2 crushed cardamom pods and a small cinnamon stick, add 2 teaspoons of Kashmiri Kahwa [[p01]] and a few saffron threads, steep 3 minutes, then add honey and crushed almonds.';
  }
  if (word(/what is (kahwa|qahwa)|about kahwa/))
    return 'Kahwa is a light green tea from Kashmir and northern Pakistan, brewed with saffron, cardamom and cinnamon and served with almonds. It is warming and gentle, perfect after dinner. Try our Kashmiri Kahwa [[p01]].';
  if (word(/what is (pink tea|noon chai)/))
    return 'Pink tea, or noon chai, is a Kashmiri tea made from special green tea leaves cooked with a pinch of baking soda, then milk, which turns it pink. It is traditionally a little salty. Our Noon Chai Pink Tea Leaves [[p02]] are made for it.';
  if (word(/benefit|healthy|health|good for/))
    return 'Green tea and kahwa are full of antioxidants, herbal teas like Chamomile Night [[p10]] and Mint & Lemongrass [[p09]] are caffeine free and calming, and spices like cardamom and cinnamon help digestion. For any health condition, please ask your doctor.';
  if (word(/caffeine/)) {
    const free = inStock.filter((p) => p.caffeine === 'None' && p.category === 'Kahwa & Herbal');
    return `Caffeine free: ${free.map(tag).join(', ')}. Kashmiri Kahwa is low in caffeine, and our black teas are the strongest.`;
  }
  if (word(/strong|morning|energy|wake/)) {
    const list = inStock.filter((p) => p.caffeine === 'High').slice(0, 3);
    return `For a strong morning cup try ${list.map(tag).join(', ')}.`;
  }
  const CATS = [['teaware', 'Teaware'], ['spice', 'Spices'], ['green tea', 'Green Tea'], ['black tea', 'Black Tea'], ['herbal', 'Kahwa & Herbal']];
  const cat = CATS.find(([k]) => q.includes(k));
  if (cat) {
    const list = inStock.filter((p) => p.category === cat[1]);
    return list.length ? `Our ${cat[1]}${within}: ${list.map(tag).join(', ')}.` : `Nothing in ${cat[1]}${within} is in stock right now.`;
  }

  const matches = findProducts(q, products).slice(0, 3);
  if (matches.length) {
    if (has(q, 'price', 'cost', 'how much', 'rs'))
      return matches.map((p) => `${p.name} [[${p.id}]] costs ${rs(p.price)} for ${p.weight}${p.stock ? '' : ' (currently out of stock)'}.`).join(' ');
    return matches.map((p) => `${p.name} [[${p.id}]] (${rs(p.price)}): ${p.description}`).join('\n');
  }
  return 'Sorry, I did not quite get that. I am the Kahwa House assistant, so I am best with our teas, spices and teaware. Try asking "What is good for sleep?", "How do I make pink tea?" or "Suggest a gift under Rs. 3,000".';
}
