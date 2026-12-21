import { useSyncExternalStore } from 'react'

/**
 * «الوضع الليلي»: `data-theme="dark"` on <html> (its colours are in index.css). The choice is kept in
 * this browser; index.html applies it before the first paint. Light until someone chooses otherwise.
 */
const KEY = 'theme'
const listeners = new Set()

export const isDark = () => document.documentElement.dataset.theme === 'dark'

export function setDark(dark) {
  const apply = () => {
    if (dark) document.documentElement.dataset.theme = 'dark'
    else delete document.documentElement.dataset.theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0a1511' : '#1a6049')
    listeners.forEach((notify) => notify())
  }
  try {
    window.localStorage.setItem(KEY, dark ? 'dark' : 'light')
  } catch {
    /* blocked storage: the choice lasts until the page is closed */
  }
  // a short cross-fade where the browser can do it
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (document.startViewTransition && !still) document.startViewTransition(apply)
  else apply()
}

function subscribe(notify) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

/** [dark, toggle] */
export function useTheme() {
  const dark = useSyncExternalStore(subscribe, isDark)
  return [dark, () => setDark(!isDark())]
}
