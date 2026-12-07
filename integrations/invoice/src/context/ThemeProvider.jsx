import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './theme-context';

// The index.html inline script applies the same key before React boots, so there is no flash of
// the wrong theme. This provider keeps React in step, follows the OS in "system" mode, and syncs
// the choice across tabs.
export const THEME_STORAGE_KEY = 'vipervoid.invoice.theme';
const LEGACY_THEME_KEY = 'jellykit.invoice.theme';

const MODES = new Set(['system', 'light', 'dark']);
const DARK_QUERY = '(prefers-color-scheme: dark)';
const DARK_THEME_COLOR = '#0e1310';
const LIGHT_THEME_COLOR = '#fafafa';

const systemTheme = () => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');

const storedMode = () => {
  try {
    const param = new URLSearchParams(location.search).get('theme');
    if (MODES.has(param)) return param;
    if (window.parent !== window) {
      const host = JSON.parse(localStorage.getItem('vipervoid.preferences') || 'null');
      if (MODES.has(host?.theme)) return host.theme;
    }
    let value = localStorage.getItem(THEME_STORAGE_KEY);
    const legacy = localStorage.getItem(LEGACY_THEME_KEY);
    if (!MODES.has(value) && MODES.has(legacy)) {
      value = legacy;
      localStorage.setItem(THEME_STORAGE_KEY, value);
    }
    if (legacy !== null) localStorage.removeItem(LEGACY_THEME_KEY);
    return MODES.has(value) ? value : 'system';
  } catch {
    return 'system';
  }
};

// Synchronize root theme before first React mount so there is zero flash inside vipervoid.
{
  const preMode = storedMode();
  const preResolved = preMode === 'system' ? systemTheme() : preMode;
  document.documentElement.dataset.theme = preResolved;
  document.documentElement.dataset.themeMode = preMode;
}

const initialTheme = () => {
  const attr = document.documentElement.dataset.theme;
  return attr === 'dark' || attr === 'light' ? attr : systemTheme();
};

export default function ThemeProvider({ children }) {
  const [mode, setModeState] = useState(storedMode);
  const [resolvedTheme, setResolvedTheme] = useState(initialTheme);

  const apply = useCallback((nextMode) => {
    const resolved = nextMode === 'system' ? systemTheme() : nextMode;
    const root = document.documentElement;

    root.dataset.theme = resolved;
    root.dataset.themeMode = nextMode;
    setResolvedTheme(resolved);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    } catch {
      // Private mode or storage disabled: the theme still applies for this visit.
    }

    // The browser's address bar / PWA title bar follows the app.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? DARK_THEME_COLOR : LIGHT_THEME_COLOR);
  }, []);

  useEffect(() => {
    apply(mode);
  }, [mode, apply]);

  // In "system" mode, follow the OS when the person switches appearance while the app is open.
  useEffect(() => {
    if (mode !== 'system') return undefined;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => apply('system');

    if (media.addEventListener) media.addEventListener('change', onChange);
    else media.addListener(onChange);

    return () => {
      if (media.removeEventListener) media.removeEventListener('change', onChange);
      else media.removeListener(onChange);
    };
  }, [mode, apply]);

  // Another tab picked a theme: follow it here too.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      setModeState(MODES.has(event.newValue) ? event.newValue : 'system');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setMode = useCallback((next) => {
    if (MODES.has(next)) setModeState(next);
  }, []);

  const value = useMemo(() => ({ mode, resolvedTheme, setMode }), [mode, resolvedTheme, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
