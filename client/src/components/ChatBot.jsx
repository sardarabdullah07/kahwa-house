import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, rs } from '../api.js';
import { useProducts } from '../context/ProductsContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import ProductArt from './ProductArt.jsx';
import { ChatIcon, CloseIcon, SendIcon, HistoryIcon, PlusIcon, TrashIcon, ChevronIcon } from './Icons.jsx';
import useLocalStorage from '../hooks/useLocalStorage.js';

const GREETING = {
  role: 'assistant',
  content: 'Assalam o Alaikum! I am Chai Wala, the Kahwa House assistant. Ask me about our teas, prices, brewing, or what to buy as a gift.',
};
const SUGGESTIONS = ['What is good for sleep?', 'Price of Kashmiri Kahwa?', 'Suggest a gift under Rs. 3,000', 'How do I make pink tea?'];
// Follow-up questions offered after each answer, picked by topic.
const FOLLOW_UPS = [
  [/sleep|herbal|caffeine/i, ['Which teas are caffeine free?', 'How do I brew chamomile?']],
  [/kahwa|saffron/i, ['How do I make Kashmiri Kahwa?', 'Is there a cheaper kahwa?']],
  [/gift|teaware|cup|set/i, ['Show me teaware', 'Suggest a gift under Rs. 2,000']],
  [/pink|chai|black/i, ['Which black tea is strongest?', 'What spices go in masala chai?']],
  [/deliver|shipping|return|payment/i, ['Do you have cash on delivery?', 'What is the return policy?']],
];
const DEFAULT_FOLLOW = ['What are your best sellers?', 'How long does delivery take?'];
const newChat = () => ({ id: Math.random().toString(36).slice(2, 10), createdAt: Date.now(), updatedAt: Date.now(), messages: [{ ...GREETING, at: Date.now() }] });
const time = (t) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const day = (t) => {
  const d = new Date(t); const today = new Date();
  if (d.toDateString() === today.toDateString()) return `Today, ${time(t)}`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + `, ${time(t)}`;
};


// Split a reply into text and [[p01]] product tags.
function Reply({ text }) {
  const { products } = useProducts();
  const { add } = useCart();
  const parts = text.split(/(\[\[p\d+\]\])/g);
  const ids = [...new Set([...text.matchAll(/\[\[(p\d+)\]\]/g)].map((m) => m[1]))];
  const cards = ids.map((id) => products.find((p) => p.id === id)).filter(Boolean);
  return (
    <>
      <p className="msg__text">{parts.filter((p) => !/^\[\[p\d+\]\]$/.test(p)).join('').replace(/[ \t]{2,}/g, ' ').replace(/ +([.,!?)])/g, '$1')}</p>
      {cards.length > 0 && (
        <div className="msg__cards">
          {cards.map((p) => (
            <div key={p.id} className="mini">
              <Link to={`/product/${p.id}`} className="mini__art" aria-label={p.name}><ProductArt product={p} /></Link>
              <div>
                <Link to={`/product/${p.id}`} className="mini__name">{p.name}</Link>
                <span className="mini__price">{rs(p.price)}</span>
              </div>
              <button className="btn btn--tiny" disabled={!p.stock} onClick={() => add(p)}>{p.stock ? 'Add' : 'Sold out'}</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('chat'); // 'chat' | 'history'
  const [chats, setChats] = useLocalStorage('kh-chats', []);
  const [activeId, setActiveId] = useLocalStorage('kh-chat-active', null);
  const [draft, setDraft] = useState(newChat);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState('');
  const [confirm, setConfirm] = useState(null); // 'clear' | 'clear-all'
  const { items } = useCart();
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const { pathname } = useLocation();

  const chat = chats.find((c) => c.id === activeId) || draft;
  const messages = chat.messages;
  const asked = new Set(messages.filter((m) => m.role === 'user').map((m) => m.content));
  const last = [...messages].reverse().find((m) => m.role === 'assistant');
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const follow = (FOLLOW_UPS.find(([re]) => re.test(`${lastUser?.content} ${last?.content}`))?.[1] || DEFAULT_FOLLOW).filter((q) => !asked.has(q));

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length, busy, open, view]);
  useEffect(() => { if (open && view === 'chat') inputRef.current?.focus(); }, [open, view, activeId]);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Save a conversation into history (newest first, at most 20 kept).
  function save(c) {
    setChats((list) => [c, ...list.filter((x) => x.id !== c.id)].slice(0, 20));
    setActiveId(c.id);
  }

  async function send(text) {
    const content = text.trim();
    if (!content || busy) return;
    const base = { ...chat, title: chat.title || content.slice(0, 60) };
    const next = [...base.messages, { role: 'user', content, at: Date.now() }];
    save({ ...base, messages: next, updatedAt: Date.now() });
    setInput('');
    setBusy(true);
    let reply;
    try {
      const res = await api('/chat', {
        method: 'POST',
        body: { messages: next.slice(1).filter((m) => !m.error).map(({ role, content: c }) => ({ role, content: c })), cart: items.map((i) => ({ name: i.name, qty: i.qty })) },
      });
      setSource(res.source);
      reply = { role: 'assistant', content: res.reply, at: Date.now() };
    } catch (e) {
      const down = /fetch|network|500|502|503|504/i.test(e.message);
      reply = {
        role: 'assistant', error: true, at: Date.now(),
        content: down
          ? 'The store server is not running, so I cannot answer yet. Start it with "npm run dev" in the project folder, then send your question again.'
          : `Something went wrong (${e.message}). Please try again.`,
      };
    } finally {
      setBusy(false);
    }
    save({ ...base, messages: [...next, reply], updatedAt: Date.now() });
  }

  function startNew() { setDraft(newChat()); setActiveId(null); setView('chat'); setConfirm(null); }
  function clearCurrent() {
    setChats((list) => list.filter((c) => c.id !== chat.id));
    startNew();
  }
  function remove(id) {
    setChats((list) => list.filter((c) => c.id !== id));
    if (id === activeId) startNew();
  }

  if (pathname.startsWith('/admin')) return null;
  const hasHistory = chats.length > 0;

  return (
    <>
      <button className={`chat-launch ${open ? 'is-hidden' : ''}`} onClick={() => setOpen(true)} aria-label="Open chat assistant">
        <ChatIcon /> <span>Ask Chai Wala</span>
      </button>
      {open && (
        <section className="chat" aria-label="Chat assistant">
          <header className="chat__head">
            {view === 'history' ? (
              <button className="icon-btn" onClick={() => setView('chat')} aria-label="Back to conversation"><ChevronIcon dir="left" /></button>
            ) : null}
            <div className="chat__title">
              <h2>{view === 'history' ? 'Chat history' : 'Chai Wala'}</h2>
              <p>{view === 'history' ? `${chats.length} saved ${chats.length === 1 ? 'conversation' : 'conversations'}` : (busy ? 'Typing…' : source ? `Answered by ${source}` : 'AI shopping assistant')}</p>
            </div>
            {view === 'chat' && (
              <>
                <button className="icon-btn" onClick={() => setView('history')} aria-label="Chat history" title="Chat history"><HistoryIcon /></button>
                <button className="icon-btn" onClick={startNew} aria-label="New conversation" title="New conversation"><PlusIcon /></button>
                <button className="icon-btn" onClick={() => setConfirm('clear')} disabled={messages.length <= 1} aria-label="Clear this conversation" title="Clear conversation"><TrashIcon /></button>
              </>
            )}
            <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close chat"><CloseIcon /></button>
          </header>

          {confirm && (
            <div className="chat__confirm" role="alertdialog" aria-label="Confirm">
              <p>{confirm === 'clear' ? 'Delete this conversation? It will be removed from your history.' : `Delete all ${chats.length} saved conversations?`}</p>
              <div>
                <button className="btn btn--tiny btn--ghost" onClick={() => setConfirm(null)}>Keep</button>
                <button className="btn btn--tiny btn--danger" onClick={() => { if (confirm === 'clear') clearCurrent(); else { setChats([]); startNew(); } setConfirm(null); }}>Delete</button>
              </div>
            </div>
          )}

          {view === 'history' ? (
            <div className="chat__list chat__history">
              {!hasHistory ? <p className="muted chat__empty">No saved conversations yet. Questions you ask are kept here on this device.</p> : (
                <ul className="convos">
                  {chats.map((c) => (
                    <li key={c.id} className={c.id === activeId ? 'is-on' : ''}>
                      <button className="convos__open" onClick={() => { setActiveId(c.id); setView('chat'); }}>
                        <strong>{c.title || 'New conversation'}</strong>
                        <span>{day(c.updatedAt)} · {c.messages.filter((m) => m.role === 'user').length} questions</span>
                      </button>
                      <button className="icon-btn" onClick={() => remove(c.id)} aria-label={`Delete conversation ${c.title}`}><TrashIcon width="18" height="18" /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="chat__history-foot">
                <button className="btn btn--ghost btn--tiny" onClick={startNew}><PlusIcon width="16" height="16" /> New conversation</button>
                {hasHistory && <button className="link text-danger" onClick={() => setConfirm('clear-all')}>Clear all history</button>}
              </div>
            </div>
          ) : (
            <>
              <div className="chat__list" ref={listRef} aria-live="polite">
                {messages.map((m, i) => (
                  <div key={i} className={`msg msg--${m.role} ${m.error ? 'msg--error' : ''}`}>
                    {m.role === 'assistant' ? <Reply text={m.content} /> : <p className="msg__text">{m.content}</p>}
                    {m.at && <time className="msg__time">{time(m.at)}</time>}
                  </div>
                ))}
                {busy && (
                  <div className="msg msg--assistant msg--typing">
                    <span className="typing" aria-hidden="true"><i /><i /><i /></span>
                    <span className="sr-only">Chai Wala is typing</span>
                  </div>
                )}
                {!busy && (
                  <div className="chips">
                    {messages.length <= 1 && <p className="chips__label">Try asking</p>}
                    {(messages.length <= 1 ? SUGGESTIONS : follow).map((q) => <button key={q} className="chip" onClick={() => send(q)}>{q}</button>)}
                  </div>
                )}
              </div>
              <form className="chat__form" onSubmit={(e) => { e.preventDefault(); send(input); }}>
                <label htmlFor="chat-input" className="sr-only">Message</label>
                <input id="chat-input" ref={inputRef} value={input} maxLength={500} onChange={(e) => setInput(e.target.value)} placeholder="Ask about a tea, price or anything else" autoComplete="off" />
                <button className="btn btn--icon" disabled={busy || !input.trim()} aria-label="Send message"><SendIcon /></button>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
