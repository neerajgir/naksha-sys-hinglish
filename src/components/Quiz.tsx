'use client'

import { useEffect, useMemo, useState } from 'react'
import { useProgress } from '@/lib/progress'

type QuizItem = { q: string; options: string[]; answer: number; why: string }

export default function Quiz({ slug, items }: { slug: string; items: QuizItem[] }) {
  const { setQuizBest, progress } = useProgress()
  const [picked, setPicked] = useState<Record<number, number>>({})
  const [resetKey, setResetKey] = useState(0)

  const answered = Object.keys(picked).length
  const allDone = answered === items.length && items.length > 0
  const score = useMemo(
    () => items.reduce((n, it, i) => n + (picked[i] === it.answer ? 1 : 0), 0),
    [items, picked]
  )
  const best = progress[slug]?.quizBest

  useEffect(() => {
    if (allDone) setQuizBest(slug, score, items.length)
  }, [allDone, score, items.length, slug, setQuizBest])

  const pick = (qi: number, oi: number) => {
    if (picked[qi] !== undefined) return
    setPicked((p) => ({ ...p, [qi]: oi }))
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-3">
        <span className="eyebrow text-muted">quiz · {items.length} questions</span>
        <div className="flex items-center gap-3">
          {best && (
            <span className="font-mono text-xs text-pass">
              best {best.score}/{best.total}
            </span>
          )}
          <span className="font-mono text-sm font-semibold tabular-nums text-ink">
            {score}/{answered || items.length}
          </span>
          {answered > 0 && (
            <button
              type="button"
              onClick={() => {
                setPicked({})
                setResetKey((k) => k + 1)
              }}
              className="rounded-md border border-line-strong px-2.5 py-1 text-xs text-muted transition-colors hover:border-wire hover:text-wire"
            >
              ↺ Reset
            </button>
          )}
        </div>
      </div>

      <ol key={resetKey} className="space-y-6">
        {items.map((it, qi) => {
          const chosen = picked[qi]
          const revealed = chosen !== undefined
          return (
            <li key={qi} className="rounded-xl border border-line bg-surface p-5">
              <div className="flex gap-3">
                <span className="font-mono text-xs font-semibold text-signal">
                  Q{String(qi + 1).padStart(2, '0')}
                </span>
                <p className="text-[0.98rem] font-medium leading-relaxed text-ink">{it.q}</p>
              </div>

              <ul className="mt-3.5 space-y-2">
                {it.options.map((opt, oi) => {
                  const isAnswer = oi === it.answer
                  const isChosen = chosen === oi
                  let cls =
                    'border-line-strong bg-surface text-ink-soft hover:border-wire hover:text-wire'
                  if (revealed && isAnswer) cls = 'border-pass bg-pass-tint text-pass font-medium'
                  else if (revealed && isChosen) cls = 'border-fail bg-fail-tint text-fail font-medium'
                  else if (revealed) cls = 'border-line bg-surface text-muted opacity-70'

                  return (
                    <li key={oi}>
                      <button
                        type="button"
                        disabled={revealed}
                        onClick={() => pick(qi, oi)}
                        className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-sm transition-colors ${cls} ${
                          revealed ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="font-mono text-xs opacity-70">
                          {String.fromCharCode(97 + oi)}
                        </span>
                        <span>{opt}</span>
                        {revealed && isAnswer && <span className="ml-auto text-xs">✓</span>}
                        {revealed && isChosen && !isAnswer && <span className="ml-auto text-xs">✗</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>

              {revealed && (
                <p className="mt-3 rounded-lg bg-wire-tint/70 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                  <span className="font-semibold text-wire-deep">
                    {chosen === it.answer ? 'Sahi! ' : 'Nahi — '}
                  </span>
                  {it.why}
                </p>
              )}
            </li>
          )
        })}
      </ol>

      {allDone && (
        <div
          className={`rounded-xl border px-5 py-4 text-sm ${
            score === items.length
              ? 'border-pass bg-pass-tint text-pass'
              : 'border-signal bg-signal-tint text-ink'
          }`}
        >
          <span className="font-display font-bold">
            {score === items.length ? 'Perfect score — ye concept pakka hai.' : `${score}/${items.length} — ek baar phir se padh lo.`}
          </span>{' '}
          <span className="text-ink-soft">
            {score === items.length
              ? 'Aage badho, agla stop ready hai.'
              : 'Jo galat hue, unke why padho — wahi asli seekh hai.'}
          </span>
        </div>
      )}
    </div>
  )
}
