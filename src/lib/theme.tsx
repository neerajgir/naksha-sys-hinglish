'use client'

import { useCallback, useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'

const KEY = 'naksha.theme.v1'
const EVENT = 'naksha-theme-changed'

const listeners = new Set<() => void>()

/** Current theme from <html class>. The pre-paint script in layout.tsx decides first. */
function getSnapshot(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function getServerSnapshot(): Theme {
  return 'light'
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  window.addEventListener('storage', cb)
  return () => {
    listeners.delete(cb)
    window.removeEventListener('storage', cb)
  }
}

function emit() {
  listeners.forEach((l) => l())
  window.dispatchEvent(new Event(EVENT))
}

/** Toggle theme: flips .dark on <html> and persists the choice. */
export function toggleTheme() {
  const next: Theme = getSnapshot() === 'dark' ? 'light' : 'dark'
  document.documentElement.classList.toggle('dark', next === 'dark')
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* storage unavailable — class still toggles for this session */
  }
  emit()
  return next
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const toggle = useCallback(() => toggleTheme(), [])
  return { theme, toggle }
}
