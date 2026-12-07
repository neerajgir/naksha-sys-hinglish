'use client'

import Link from 'next/link'
import { useProgress } from '@/lib/progress'
import { useTheme } from '@/lib/theme'

export default function SiteHeader({ totalChapters }: { totalChapters: number }) {
  const { progress, hydrated } = useProgress()
  const { theme, toggle } = useTheme()
  const done = Object.values(progress).filter((c) => c.done).length
  const pct = totalChapters > 0 ? Math.round((done / totalChapters) * 100) : 0

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Naksha — home">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <path
              d="M4.5 16.5 L11 5.5 L17.5 16.5"
              stroke="var(--color-wire)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="4.5" cy="16.5" r="2.4" fill="var(--color-wire)" />
            <circle cx="11" cy="5.5" r="2.4" fill="var(--color-surface)" stroke="var(--color-wire)" strokeWidth="1.6" />
            <circle cx="17.5" cy="16.5" r="2.4" fill="var(--color-signal)" />
          </svg>
          <span className="font-display text-[1.05rem] font-bold tracking-tight text-ink">
            Naksha
          </span>
          <span className="eyebrow hidden text-muted sm:inline">system design notes</span>
        </Link>

        <nav aria-label="Site" className="ml-2 hidden items-center gap-1 sm:flex">
          <Link
            href="/"
            className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-wire-tint hover:text-wire-deep"
          >
            Chapters
          </Link>
          <Link
            href="/simulators"
            className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-wire-tint hover:text-wire-deep"
          >
            Simulators
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:ml-0" title={hydrated ? `${done}/${totalChapters} chapters complete` : undefined}>
          <div
            className="h-1.5 w-24 overflow-hidden rounded-full bg-line sm:w-36"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={totalChapters}
            aria-valuenow={hydrated ? done : 0}
            aria-label="Course progress"
          >
            <div
              className="h-full rounded-full bg-wire transition-all duration-500"
              style={{ width: hydrated ? `${pct}%` : '0%' }}
            />
          </div>
          <span className="font-mono text-xs text-muted tabular-nums">
            {hydrated ? `${done}/${totalChapters}` : '—'}
          </span>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={theme === 'dark'}
            aria-label={theme === 'dark' ? 'Light mode chalao' : 'Dark mode chalao'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line-strong bg-surface text-ink-soft transition-colors hover:border-wire hover:text-wire"
          >
            {theme === 'dark' ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.4" />
                <path d="M8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.1 1.1M11.9 11.9L13 13M13 3l-1.1 1.1M4.1 11.9L3 13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M13.2 9.3A5.4 5.4 0 0 1 6.7 2.8a5.4 5.4 0 1 0 6.5 6.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
