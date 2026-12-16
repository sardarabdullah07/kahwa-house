import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { ProductsProvider } from './context/ProductsContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { SavedProvider } from './context/SavedContext.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <ThemeProvider>
        <ToastProvider>
          <ProductsProvider>
            <SavedProvider>
              <CartProvider>
                <App />
              </CartProvider>
            </SavedProvider>
          </ProductsProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
