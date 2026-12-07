import { useEffect } from 'react'
import { useUi } from '@/store/ui'

export function useThemeClass() {
  const theme = useUi((s) => s.theme)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0e1310' : '#fafafa')
    try {
      if (window.parent === window) localStorage.setItem('vipervoid:pdf-editor-theme', theme)
      localStorage.removeItem('vise:pdf-editor-theme')
      localStorage.removeItem('jellykit:pdf-editor-theme')
    } catch {
      /* ignore */
    }
  }, [theme])
}

export const toggleTheme = () => useUi.setState((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' }))
