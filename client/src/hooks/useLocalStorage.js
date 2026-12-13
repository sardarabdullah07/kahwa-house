import { useCallback, useEffect, useState } from 'react';
import { readStorage, writeStorage } from '../api.js';

// useState that is saved to localStorage and kept in sync across browser tabs.
export default function useLocalStorage(key, initial) {
  const [value, setValue] = useState(() => readStorage(key, initial));

  useEffect(() => { writeStorage(key, value); }, [key, value]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === key) setValue(e.newValue ? JSON.parse(e.newValue) : initial);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = useCallback(() => setValue(initial), []); // eslint-disable-line react-hooks/exhaustive-deps
  return [value, setValue, reset];
}
