import { useEffect, useState } from 'react'

const THEME_KEY = 'chat-theme'

function getPreferredTheme() {
  if (typeof window === 'undefined') {
    return 'light'
  }

  const stored = window.localStorage.getItem(THEME_KEY)
  if (stored === 'dark' || stored === 'light') {
    return stored
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    getPreferredTheme() as 'light' | 'dark',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  return {
    theme,
    toggleTheme: () => {
      setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
    },
  }
}
