import { useCallback, useEffect, useState } from 'react';
import { applyTheme, getInitialTheme, saveTheme } from '../services/theme';

export default function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      saveTheme(next);
      return next;
    });
  }, []);

  return [theme, toggle];
}
