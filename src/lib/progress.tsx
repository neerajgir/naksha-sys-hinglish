'use client'

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'

export type ChapterProgress = {
  done?: boolean
  tasks?: Record<string, boolean>
  quizBest?: { score: number; total: number } | null
  challenges?: Record<string, boolean>
}
export type ProgressMap = Record<string, ChapterProgress>

const KEY = 'naksha.progress.v1'
const PROGRESS_EVENT = 'naksha-progress-changed'

type ProgressCtx = {
  progress: ProgressMap
  hydrated: boolean
  toggleTask: (slug: string, id: string) => void
  setQuizBest: (slug: string, score: number, total: number) => void
  setChallengePassed: (slug: string, id: string, passed: boolean) => void
  toggleDone: (slug: string) => void
}

const Ctx = createContext<ProgressCtx | null>(null)

const EMPTY: ProgressMap = {}

/* ---- module-level external store ---- */

let cachedRaw: string | null = null
let cachedProgress: ProgressMap = EMPTY
const listeners = new Set<() => void>()

function readStored(): ProgressMap {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === cachedRaw) return cachedProgress
    cachedRaw = raw
    cachedProgress = raw ? (JSON.parse(raw) as ProgressMap) : EMPTY
    return cachedProgress
  } catch {
    cachedRaw = null
    cachedProgress = EMPTY
    return EMPTY
  }
}

function writeStored(next: ProgressMap): void {
  try {
    const raw = JSON.stringify(next)
    localStorage.setItem(KEY, raw)
    cachedRaw = raw
    cachedProgress = next
  } catch {
    /* storage unavailable */
  }
  for (const l of listeners) l()
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== KEY) return
    cachedRaw = null // force re-read
    onChange()
  }
  const onCustom = () => {
    cachedRaw = null
    onChange()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(PROGRESS_EVENT, onCustom)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(PROGRESS_EVENT, onCustom)
  }
}

function getClientSnapshot(): ProgressMap {
  return readStored()
}

function getServerSnapshot(): ProgressMap {
  return EMPTY
}

function getClientHydrated(): boolean {
  return true
}

function getServerHydrated(): boolean {
  return false
}

/* ---- provider ---- */

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const progress = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
  const hydrated = useSyncExternalStore(subscribe, getClientHydrated, getServerHydrated)

  const patch = useCallback(
    (slug: string, fn: (c: ChapterProgress) => ChapterProgress) => {
      const prev = readStored()
      const next = { ...prev, [slug]: fn(prev[slug] ?? {}) }
      writeStored(next)
      try {
        window.dispatchEvent(new Event(PROGRESS_EVENT))
      } catch {
        /* ignore */
      }
    },
    []
  )

  const toggleTask = useCallback(
    (slug: string, id: string) =>
      patch(slug, (c) => ({
        ...c,
        tasks: { ...c.tasks, [id]: !c.tasks?.[id] },
      })),
    [patch]
  )

  const setQuizBest = useCallback(
    (slug: string, score: number, total: number) =>
      patch(slug, (c) => {
        const best = c.quizBest
        const better =
          !best || score / total > best.score / best.total || (score === total && best.score < score)
        return { ...c, quizBest: better ? { score, total } : best }
      }),
    [patch]
  )

  const setChallengePassed = useCallback(
    (slug: string, id: string, passed: boolean) =>
      patch(slug, (c) => ({
        ...c,
        challenges: { ...c.challenges, [id]: passed || Boolean(c.challenges?.[id]) },
      })),
    [patch]
  )

  const toggleDone = useCallback(
    (slug: string) => patch(slug, (c) => ({ ...c, done: !c.done })),
    [patch]
  )

  const value = useMemo(
    () => ({ progress, hydrated, toggleTask, setQuizBest, setChallengePassed, toggleDone }),
    [progress, hydrated, toggleTask, setQuizBest, setChallengePassed, toggleDone]
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useProgress(): ProgressCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useProgress must be used inside <ProgressProvider>')
  return ctx
}
