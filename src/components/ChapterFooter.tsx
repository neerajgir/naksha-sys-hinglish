'use client'

import Link from 'next/link'
import { useProgress } from '@/lib/progress'

type Nav = { number: number; slug: string; title: string }

export default function ChapterFooter({
  slug,
  prev,
  next,
}: {
  slug: string
  prev: Nav | null
  next: Nav | null
}) {
  const { progress, toggleDone, hydrated } = useProgress()
  const done = hydrated && Boolean(progress[slug]?.done)

  return (
    <div className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-3">
            {prev ? (
              <Link
                href={`/chapters/${prev.slug}`}
                className="group rounded-lg border border-line-strong px-4 py-2.5 text-sm transition-colors hover:border-wire"
              >
                <span className="eyebrow block text-[9px] text-muted">← pichla</span>
                <span className="font-medium text-ink-soft group-hover:text-wire">
                  {prev.number}. {prev.title}
                </span>
              </Link>
            ) : (
              <span className="text-sm text-muted">← shuruaat</span>
            )}
            {next && (
              <Link
                href={`/chapters/${next.slug}`}
                className="group rounded-lg border border-line-strong px-4 py-2.5 text-sm transition-colors hover:border-wire"
              >
                <span className="eyebrow block text-[9px] text-muted">agla →</span>
                <span className="font-medium text-ink-soft group-hover:text-wire">
                  {next.number}. {next.title}
                </span>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => toggleDone(slug)}
            aria-pressed={done}
            className={`rounded-lg px-5 py-2.5 font-display text-sm font-semibold transition-colors ${
              done
                ? 'border border-pass bg-pass-tint text-pass'
                : 'bg-ink text-surface hover:bg-wire'
            }`}
          >
            {done ? '✓ Chapter complete' : 'Mark as complete'}
          </button>
        </div>
      </div>
    </div>
  )
}
