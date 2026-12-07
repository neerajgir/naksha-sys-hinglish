'use client'

import Link from 'next/link'
import { useProgress } from '@/lib/progress'

type Chapter = { number: number; slug: string; title: string }
type Module = {
  id: string
  title: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  blurb: string
  chapters: string[]
}

const LEVEL_STYLES: Record<string, string> = {
  Beginner: 'bg-wire-tint text-wire-deep',
  Intermediate: 'bg-signal-tint text-signal',
  Advanced: 'bg-ink text-surface',
}

export default function RouteMap({ modules, chapters }: { modules: Module[]; chapters: Chapter[] }) {
  const { progress, hydrated } = useProgress()

  const bySlug = new Map(chapters.map((c) => [c.slug, c]))
  const ordered = chapters.map((c) => c.slug)
  const isDone = (slug: string) => Boolean(progress[slug]?.done)
  const currentSlug = hydrated ? ordered.find((s) => !isDone(s)) : undefined

  return (
    <div className="space-y-5">
      {modules.map((mod, mi) => {
        const items = mod.chapters.map((s) => bySlug.get(s)).filter(Boolean) as Chapter[]
        const doneCount = hydrated ? items.filter((c) => isDone(c.slug)).length : 0

        return (
          <section
            key={mod.id}
            className="rounded-xl border border-line bg-surface"
            aria-label={`${mod.title} module`}
          >
            {/* lane header */}
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b border-line/70 px-5 py-4">
              <span className="font-mono text-lg font-semibold leading-none text-signal pt-0.5">
                {String(mi + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="font-display text-base font-bold tracking-tight text-ink">
                    {mod.title}
                  </h3>
                  <span className={`eyebrow rounded-full px-2 py-0.5 ${LEVEL_STYLES[mod.level]}`}>
                    {mod.level}
                  </span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-muted">{mod.blurb}</p>
              </div>
              <span className="font-mono text-xs tabular-nums text-muted">
                {hydrated ? `${doneCount}/${items.length}` : `${items.length} ch.`}
              </span>
            </div>

            {/* the route line */}
            <div className="relative px-5 py-5">
              <div
                className="pointer-events-none absolute left-8 right-8 top-[46px] hidden border-t border-dashed border-line-strong md:block"
                aria-hidden="true"
              />
              <ol className="relative flex flex-wrap gap-x-1 gap-y-6 md:gap-x-3">
                {items.map((ch) => {
                  const done = hydrated && isDone(ch.slug)
                  const current = hydrated && ch.slug === currentSlug
                  return (
                    <li key={ch.slug} className="w-[92px] shrink-0 sm:w-[108px]">
                      <Link
                        href={`/chapters/${ch.slug}`}
                        className="group flex flex-col items-center text-center"
                      >
                        <span
                          className={`flex h-12 w-12 items-center justify-center rounded-full border-2 font-mono text-sm font-semibold transition-all duration-200
                            ${
                              done
                                ? 'border-wire bg-wire text-on-accent'
                                : current
                                  ? 'border-signal bg-signal-tint text-signal shadow-[0_0_0_4px_rgba(224,135,10,0.15)]'
                                  : 'border-line-strong bg-surface text-muted group-hover:border-wire group-hover:text-wire'
                            }`}
                        >
                          {done ? '✓' : ch.number}
                        </span>
                        <span
                          className={`mt-2 text-[11.5px] leading-tight ${
                            current ? 'font-semibold text-ink' : 'text-ink-soft'
                          } group-hover:text-wire`}
                        >
                          {ch.title}
                        </span>
                        {current && (
                          <span className="eyebrow mt-1 text-[9px] text-signal">ab yahan</span>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ol>
            </div>
          </section>
        )
      })}
    </div>
  )
}
