'use client'

import { useState } from 'react'
import { useProgress } from '@/lib/progress'

type Task = { id: string; text: string; hint?: string }

export default function TaskList({ slug, tasks }: { slug: string; tasks: Task[] }) {
  const { progress, toggleTask, hydrated } = useProgress()
  const state = progress[slug]?.tasks ?? {}
  const done = tasks.filter((t) => state[t.id]).length
  const [openHint, setOpenHint] = useState<string | null>(null)

  return (
    <div className="rounded-xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <span className="eyebrow text-muted">tasks · hands-on</span>
        <span className="font-mono text-xs tabular-nums text-muted">
          {hydrated ? `${done}/${tasks.length}` : `0/${tasks.length}`}
        </span>
      </div>

      <ul className="space-y-3">
        {tasks.map((t, i) => {
          const on = hydrated && Boolean(state[t.id])
          return (
            <li key={t.id} className="flex items-start gap-3">
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                aria-label={`Task ${i + 1}`}
                onClick={() => toggleTask(slug, t.id)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 text-[11px] font-bold transition-colors ${
                  on
                    ? 'border-pass bg-pass text-on-accent'
                    : 'border-line-strong bg-surface text-transparent hover:border-wire'
                }`}
              >
                ✓
              </button>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[0.95rem] leading-relaxed ${
                    on ? 'text-muted line-through decoration-line-strong' : 'text-ink-soft'
                  }`}
                >
                  <span className="mr-2 font-mono text-xs text-signal">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  {t.text}
                </p>
                {t.hint && (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => setOpenHint(openHint === t.id ? null : t.id)}
                      className="eyebrow text-[9.5px] text-wire hover:underline"
                    >
                      {openHint === t.id ? 'hint band karo' : 'hint dekho'}
                    </button>
                    {openHint === t.id && (
                      <p className="mt-1 rounded-md bg-wire-tint/60 px-3 py-2 text-[13px] text-ink-soft">
                        {t.hint}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
