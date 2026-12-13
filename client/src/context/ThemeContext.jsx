import { createContext, useContext, useEffect } from 'react';
import useLocalStorage from '../hooks/useLocalStorage.js';

const ThemeContext = createContext(null);
const systemTheme = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

// Light and dark mode. The choice is saved in localStorage ("kh-theme");
// until the visitor chooses, the store follows the device setting.
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useLocalStorage('kh-theme', null);
  const active = theme || systemTheme();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.dataset.theme = active;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', active === 'dark' ? '#07160F' : '#0F3D2E');
    const t = setTimeout(() => root.classList.remove('theme-switching'), 350);
    return () => clearTimeout(t);
  }, [active]);

  const toggle = () => setTheme(active === 'dark' ? 'light' : 'dark');
  return <ThemeContext.Provider value={{ theme: active, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
