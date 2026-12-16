# Kahwa House – E-Commerce Website with AI Chatbot

Web Systems and Techniques, Assignment 4 (extension of Assignment 3, CLO 3).<br>
Sardar Abdullah Zaheer, 01-135232-089, BS(IT).

Kahwa House is a responsive online store for Pakistani teas, spices and teaware. It is built with
**React.js** (Vite) on the frontend and **Node.js + Express.js** on the backend. A **Google Gemini**
chatbot answers customer questions about the products. Every order triggers an **automated
confirmation message** and a **notification** in the admin dashboard.

**Live demo:** https://sardarabdullah07.github.io/kahwa-house/

The live demo is a static build (`npm run build:pages`) hosted on GitHub Pages. With no server there, the API runs inside the browser (`client/src/demo/mockApi.js`): data is kept in the visitor's own browser, and the chatbot uses the offline assistant instead of Gemini. Admin password: `admin123`. Run the project locally (below) for the full Express server and Gemini chatbot.

## Screenshots

| Light mode | Dark mode |
|---|---|
| ![Homepage in light mode](docs/home-light.png) | ![Homepage in dark mode](docs/home-dark.png) |
| ![Product comparison](docs/compare.png) | ![Dashboard in dark mode](docs/dashboard-dark.png) |

| Chatbot history | Order history | Phone |
|---|---|---|
| ![Chat history](docs/chat-history.png) | ![Order history](docs/order-history.png) | ![Phone, dark mode](docs/phone-dark.png) |

## New in Assignment 4

- **Dark and light mode** (header and admin toggle), saved in the browser and applied before first paint.
- **Motion**: hero sequence, page fade, dialogs, heart pop, compare tray, chart transitions; all off for reduced-motion users.
- **State**: Theme, Toast, Products, Saved and Cart contexts; `useLocalStorage` and `useDebounce` hooks.
- **Reusable components**: Pagination, Modal, QuickView, SearchBox, CompareTray, skeletons, ErrorState, ErrorBoundary.
- **Validation and errors**: field messages on checkout, order lookup, admin sign-in and the product form; retry panels on network errors.
- **Pagination** for the shop (8/12/24 per page, page in the URL), order history and admin tables.
- **Advanced search**: "exact phrases", `-excluded` words, field scope, relevance sort, typo tolerance, "Did you mean", live header suggestions and search history.
- **Dashboard**: period / category / status / payment filters, revenue, category, status, payment, best-seller and low-stock panels, skeletons, "Updating…" state, error with Try again.
- **Chatbot**: saved conversation history, typing indicator, starter and follow-up questions, clear one or all conversations.
- **Wishlist**, **product comparison** (up to 4) and **order history** (by device or by email, with a status tracker and Buy again).

### localStorage keys

`kh-theme`, `kh-cart`, `kh-wishlist`, `kh-compare`, `kh-recent`, `kh-searches`, `kh-chats`, `kh-chat-active`,
`kh-my-orders`, `kh-order-email`, `kh-per-page`, `kh-dash-filters`.

## Features

| Requirement | Where |
|---|---|
| Homepage, product listing, product details, cart, checkout | `client/src/pages/Home.jsx`, `Shop.jsx`, `ProductPage.jsx`, `Cart.jsx`, `Checkout.jsx` |
| Search, filtering (category, price, caffeine, stock, sale) and sorting (7 options) | `client/src/pages/Shop.jsx` |
| Admin panel: add, edit, delete products | `client/src/pages/Admin.jsx` → Products |
| Sales statistics and order information | `Admin.jsx` → Overview (KPIs, revenue chart, category revenue, best sellers, low stock) and Orders |
| AI chatbot for products, prices and recommendations, plus general questions | `client/src/components/ChatBot.jsx`, `server/chatbot.js` |
| Automated order confirmation messages | `server/automation.js`, order page, Admin → Automated messages |
| Notifications when customers place orders | toast on checkout; admin bell + toast (polls every 5 s) |

## Run it

Requires Node.js 18 or newer.

```bash
npm install
cp .env.example .env      # then paste your Gemini key into .env
npm run dev
```

* Store: http://127.0.0.1:5173
* Admin: http://127.0.0.1:5173/admin (password `admin123`, set by `ADMIN_PASSWORD` in `.env`)
* API: http://localhost:5000/api

Get a free Gemini key at https://aistudio.google.com/apikey. Without a key the chatbot still
works using a built-in offline assistant that answers from the same product catalogue.

For production: `npm run build` then `npm start` serves the built site and API on port 5000.

## Project structure

```
server/
  index.js        Express routes: products, orders, admin, chat
  chatbot.js      Gemini API call with the live catalogue as context + offline fallback
  automation.js   order confirmation and status-update messages
  store.js        JSON-file storage (server/data/*.json, created on first run)
  data/seed-products.json
client/
  index.html
  src/
    App.jsx, main.jsx, api.js, styles.css
    context/      ProductsContext, CartContext (localStorage), ToastContext (notifications)
    components/   Layout, ProductCard, ProductArt (product photo with placeholder fallback), ChatBot, Charts, Icons
    pages/        Home, Shop, ProductPage, Cart, Checkout, OrderConfirmed, Admin, NotFound
```

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/products` | all products |
| GET | `/api/products/:id` | one product |
| POST / PUT / DELETE | `/api/products[/:id]` | add / edit / delete (admin token) |
| POST | `/api/orders` | place an order; returns the order with its automatic confirmation |
| GET | `/api/orders/:id` | order status page |
| POST | `/api/chat` | chatbot reply (`{ messages, cart }`) |
| POST | `/api/admin/login` | returns an admin token |
| POST | `/api/orders/lookup` | orders for an email (`{ email }`) |
| GET | `/api/admin/stats?range=&category=&status=&payment=` | filtered dashboard statistics |
| GET | `/api/admin/orders`, `/api/admin/outbox` | dashboard data |
| PATCH | `/api/admin/orders/:id` | change order status (sends an automatic update) |

To reset the store to its starting data, stop the server and delete `server/data/products.json`,
`orders.json` and `outbox.json`.

## Design

* Palette: warm ivory background, deep emerald brand colour, gold accents (CSS variables at the top of `client/src/styles.css`).
* Type: Playfair Display for headings, Inter for interface text.
* The site declares `color-scheme: only light` and routes link colours through a `--lc` variable, so browser dark-mode tools do not repaint it.

## Photo credits

Product, hero and brewing photos are free-licence images from [Pexels](https://www.pexels.com), cropped and saved as WebP in `client/public/images`. Photographers include Victoria Bowers, Nidhin K S, Ruby Sengar, Sreeraj R, Anna Pou, Dina Nasyrova, hello aesthe, Alexander Popadin and Julia Filirovska. To change a product photo, open Admin > Products > Edit and set the Photo URL.
