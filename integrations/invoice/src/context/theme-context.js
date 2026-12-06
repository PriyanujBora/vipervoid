import { createContext } from 'react';

// { mode: 'system' | 'light' | 'dark', resolvedTheme: 'light' | 'dark', setMode }
// Provided by ThemeProvider; read it with the useTheme() hook.
export const ThemeContext = createContext(null);
