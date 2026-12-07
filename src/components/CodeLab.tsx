'use client'

import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@/lib/progress'

type Challenge = {
  id: string
  title: string
  brief: string
  starterCode: string
  tests: string[]
  solution: string
}
type TestResult = { pass: boolean; msg: string }

function makeAssert() {
  const fmt = (v: unknown) => {
    try {
      return typeof v === 'string' ? JSON.stringify(v) : String(v)
    } catch {
      return String(v)
    }
  }
  const assert = (cond: unknown, msg = 'assertion fail ho gayi') => {
    if (!cond) throw new Error(msg)
  }
  assert.equal = (actual: unknown, expected: unknown, msg?: string) => {
    if (actual !== expected) {
      throw new Error(msg ?? `expected ${fmt(expected)}, mila ${fmt(actual)}`)
    }
  }
  return assert
}

/** Renders `inline code` inside plain-text briefs as <code>. */
function Brief({ text }: { text: string }) {
  const parts = text.split(/`([^`]+)`/g)
  return (
    <p className="text-[0.94rem] leading-relaxed text-ink-soft">
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <code
            key={i}
            className="rounded bg-wire-tint px-1.5 py-0.5 font-mono text-[0.85em] text-wire-deep"
          >
            {p}
          </code>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </p>
  )
}

export default function CodeLab({ slug, challenge }: { slug: string; challenge: Challenge }) {
  const { progress, setChallengePassed, hydrated } = useProgress()
  const passed = hydrated && Boolean(progress[slug]?.challenges?.[challenge.id])

  const [code, setCode] = useState(challenge.starterCode)
  const [results, setResults] = useState<TestResult[] | null>(null)
  const [compileError, setCompileError] = useState<string | null>(null)
  const [showSolution, setShowSolution] = useState(false)
  const [copied, setCopied] = useState(false)

  // Existing timers must be cleared on unmount / new copy — keep a ref.
  const copyTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const run = async () => {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
      ...args: string[]
    ) => (assert: unknown) => Promise<unknown>

    try {
      new AsyncFunction('assert', `"use strict";\n${code}`)
    } catch (e) {
      setCompileError(`Syntax error: ${(e as Error).message}`)
      setResults(null)
      return
    }
    setCompileError(null)

    const out: TestResult[] = []
    for (const t of challenge.tests) {
      try {
        const fn = new AsyncFunction('assert', `"use strict";\n${code}\n;\n${t}`)
        await fn(makeAssert())
        out.push({ pass: true, msg: '' })
      } catch (e) {
        out.push({ pass: false, msg: (e as Error).message })
      }
    }
    setResults(out)
    if (out.every((r) => r.pass)) setChallengePassed(slug, challenge.id, true)
  }

  const reset = () => {
    setCode(challenge.starterCode)
    setResults(null)
    setCompileError(null)
    setShowSolution(false)
  }

  const passedCount = results?.filter((r) => r.pass).length ?? 0
  const allPassed = results !== null && results.length > 0 && passedCount === results.length

  const copySolution = async () => {
    try {
      await navigator.clipboard.writeText(challenge.solution)
      setCopied(true)
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="eyebrow rounded bg-signal-tint px-1.5 py-0.5 text-signal">lab</span>
          <h4 className="font-display text-[15px] font-bold text-ink">{challenge.title}</h4>
        </div>
        <span
          className={`eyebrow rounded-full px-2 py-0.5 ${
            passed ? 'bg-pass-tint text-pass' : 'bg-paper text-muted'
          }`}
        >
          {passed ? 'passed ✓' : 'not solved'}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <Brief text={challenge.brief} />

        {/* editor */}
        <div>
          <label htmlFor={`editor-${challenge.id}`} className="eyebrow mb-1.5 block text-muted">
            tumhara code
          </label>
          <textarea
            id={`editor-${challenge.id}`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault()
                const el = e.currentTarget
                const { selectionStart: s, selectionEnd: end } = el
                setCode(code.slice(0, s) + '  ' + code.slice(end))
                requestAnimationFrame(() => {
                  el.selectionStart = el.selectionEnd = s + 2
                })
              }
            }}
            spellCheck={false}
            className="block h-64 w-full resize-y rounded-lg border border-night bg-night p-4 font-mono text-[13px] leading-relaxed text-[#d7dce5] outline-none focus:ring-2 focus:ring-wire/50"
          />
        </div>

        {/* actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-action="run"
            onClick={run}
            className="rounded-lg bg-wire px-4 py-2 font-display text-sm font-semibold text-on-accent transition-colors hover:bg-wire-deep"
          >
            ▶ Run tests
          </button>
          <button
            type="button"
            data-action="reset"
            onClick={reset}
            className="rounded-lg border border-line-strong px-3.5 py-2 text-sm text-ink-soft transition-colors hover:border-wire hover:text-wire"
          >
            ↺ Reset
          </button>
          <button
            type="button"
            data-action="solution"
            onClick={() => setShowSolution((v) => !v)}
            className="rounded-lg border border-line-strong px-3.5 py-2 text-sm text-ink-soft transition-colors hover:border-signal hover:text-signal"
          >
            {showSolution ? 'Solution band karo' : 'Solution dikhao'}
          </button>
          <span className="ml-auto hidden font-mono text-[11px] text-muted sm:block">
            {challenge.tests.length} tests
          </span>
        </div>

        {/* results */}
        {compileError && (
          <p className="rounded-lg border border-fail bg-fail-tint px-4 py-3 font-mono text-[13px] text-fail">
            {compileError} — pehle ye fix karo.
          </p>
        )}

        {results && (
          <div
            className={`rounded-lg border px-4 py-3 ${
              allPassed ? 'border-pass bg-pass-tint' : 'border-line bg-paper'
            }`}
          >
            <div className="mb-2 flex items-center justify-between">
              <span
                className={`font-display text-sm font-bold ${allPassed ? 'text-pass' : 'text-ink'}`}
              >
                {allPassed ? 'Sab tests pass — challenge complete.' : `${passedCount}/${results.length} tests pass`}
              </span>
              {!allPassed && (
                <span className="font-mono text-[11px] text-muted">
                  galat test ka message dekho
                </span>
              )}
            </div>
            <ul className="space-y-1.5">
              {results.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5 font-mono text-[12.5px]">
                  <span className={r.pass ? 'text-pass' : 'text-fail'}>
                    {r.pass ? '✓' : '✗'}
                  </span>
                  <span className={r.pass ? 'text-ink-soft' : 'text-fail'}>
                    {r.pass ? `test ${i + 1} pass` : r.msg}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* solution */}
        {showSolution && (
          <div className="overflow-hidden rounded-lg border border-night bg-night">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
              <span className="eyebrow text-[9.5px] text-[#8aa4ff]">reference solution</span>
              <button
                type="button"
                onClick={copySolution}
                className="rounded px-2 py-1 font-mono text-[11px] text-[#9aa3b5] transition-colors hover:text-white"
              >
                {copied ? 'copied ✓' : 'copy'}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#d7dce5]">
              {challenge.solution}
            </pre>
          </div>
        )}

        <p className="font-mono text-[11px] text-muted">
          ⚠️ code browser mein chalta hai — infinite loop se bachna.
        </p>
      </div>
    </div>
  )
}
