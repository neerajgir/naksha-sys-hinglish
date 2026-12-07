'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { FAIL, FAIL_TINT, INK, PASS, PASS_TINT, SIGNAL, SimShell, SliderRow, Stat, WIRE } from './ui'
type LogRow = { id: number; result: 'allowed' | 'rejected'; at: number }

export default function RateLimiterSim() {
  const [capacity, setCapacity] = useState(10)
  const [refillPerSec, setRefillPerSec] = useState(2)
  const [playing, setPlaying] = useState(false)
  const [tokens, setTokens] = useState(10)
  const [allowed, setAllowed] = useState(0)
  const [rejected, setRejected] = useState(0)
  const [log, setLog] = useState<LogRow[]>([])
  const [burstFlash, setBurstFlash] = useState(0)
  const tokensRef = useRef(10)
  const lastRefillRef = useRef<number | null>(null)
  const idRef = useRef(1)

  const refill = useCallback(() => {
    const now = performance.now()
    if (lastRefillRef.current === null) lastRefillRef.current = now
    const elapsed = (now - lastRefillRef.current) / 1000
    lastRefillRef.current = now
    tokensRef.current = Math.min(capacity, tokensRef.current + elapsed * refillPerSec)
    setTokens(tokensRef.current)
  }, [capacity, refillPerSec])

  useEffect(() => {
    const iv = window.setInterval(refill, 100)
    return () => window.clearInterval(iv)
  }, [refill])

  useEffect(() => {
    tokensRef.current = Math.min(tokensRef.current, capacity)
    setTokens(tokensRef.current)
  }, [capacity])

  const tryRequest = useCallback((n = 1) => {
    refill()
    let a = 0
    let r = 0
    const rows: LogRow[] = []
    for (let i = 0; i < n; i++) {
      if (tokensRef.current >= 1) {
        tokensRef.current -= 1
        a += 1
        rows.push({ id: idRef.current++, result: 'allowed', at: Date.now() })
      } else {
        r += 1
        rows.push({ id: idRef.current++, result: 'rejected', at: Date.now() })
      }
    }
    setTokens(tokensRef.current)
    setAllowed((v) => v + a)
    setRejected((v) => v + r)
    setLog((l) => [...rows, ...l].slice(0, 12))
    if (r > 0) setBurstFlash((f) => f + 1)
  }, [refill])

  useEffect(() => {
    if (!playing) return
    const iv = window.setInterval(() => tryRequest(1), 450)
    return () => window.clearInterval(iv)
  }, [playing, tryRequest])

  const reset = () => {
    tokensRef.current = capacity
    setTokens(capacity)
    setAllowed(0)
    setRejected(0)
    setLog([])
    lastRefillRef.current = null
  }

  const pct = Math.round((tokens / Math.max(capacity, 1)) * 100)

  return (
    <SimShell
      eyebrow="simulator · rate limiter"
      title="Bouncer — bucket khaali to darwaza band"
      right={
        <button
          type="button"
          onClick={() => setPlaying((v) => !v)}
          aria-pressed={playing}
          className={`shrink-0 rounded-lg px-3.5 py-2 font-display text-sm font-semibold transition-colors ${
            playing ? 'border border-line-strong bg-surface text-ink hover:border-wire hover:text-wire' : 'bg-wire text-on-accent hover:bg-wire-deep'
          }`}
        >
          {playing ? '❚❚ Ruko' : '▶ Auto traffic'}
        </button>
      }
      footer={
        <p className="border-t border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-soft sm:px-5">
          <span className="font-semibold text-ink">Seekh:</span> capacity = burst kitna chalega, refill = steady rate.
          Attacker loop likhe to sirf <span className="font-mono">{capacity}</span> requests andar, baaki{' '}
          <span className="font-mono text-fail font-semibold">429</span> — server bacha raha.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          {/* bucket */}
          <div className="flex items-end gap-5">
            <div className="relative shrink-0" style={{ width: 130, height: 190 }}>
              <div className="absolute inset-0 overflow-hidden rounded-b-2xl rounded-t-sm border-2 border-ink bg-surface">
                <div
                  className="absolute bottom-0 left-0 right-0 transition-all duration-300"
                  style={{
                    height: `${pct}%`,
                    background: pct > 50 ? WIRE : pct > 20 ? SIGNAL : FAIL,
                    opacity: 0.85,
                  }}
                />
                <div className="absolute inset-x-0 top-2 text-center font-mono text-[11px] font-bold" style={{ color: pct > 60 ? 'var(--color-on-accent)' : INK }}>
                  {tokens.toFixed(1)} tokens
                </div>
              </div>
              {/* token dots */}
              <div className="pointer-events-none absolute inset-x-3 bottom-2 flex flex-wrap gap-1">
                {Array.from({ length: Math.min(Math.floor(tokens), 20) }, (_, i) => (
                  <span key={i} className="h-2.5 w-2.5 rounded-full bg-white/80" />
                ))}
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2 pb-1">
              <p className="text-[13px] leading-relaxed text-ink-soft">
                Har request = 1 token. Tokens <span className="font-mono font-semibold text-ink">{refillPerSec}/s</span> ki
                speed se bharte hain, max <span className="font-mono font-semibold text-ink">{capacity}</span>.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => tryRequest(1)}
                  className="rounded-lg bg-ink px-4 py-2 font-display text-sm font-semibold text-surface transition-colors hover:bg-wire"
                >
                  1 request bhejo
                </button>
                <button
                  type="button"
                  onClick={() => tryRequest(5)}
                  className="rounded-lg border border-signal bg-signal-tint px-4 py-2 font-display text-sm font-semibold text-signal transition-colors hover:bg-signal hover:text-on-accent"
                >
                  Burst ×5
                </button>
                <button
                  type="button"
                  onClick={() => tryRequest(15)}
                  className="rounded-lg border border-fail bg-fail-tint px-4 py-2 font-display text-sm font-semibold text-fail transition-colors hover:bg-fail hover:text-fail-tint"
                >
                  Attack ×15
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-lg border border-line-strong px-3.5 py-2 text-sm text-ink-soft transition-colors hover:border-wire hover:text-wire"
                >
                  ↺ Reset
                </button>
              </div>
              {burstFlash > 0 && rejected > 0 && (
                <p className="font-mono text-[12px] text-fail">⚠ kuch requests 429 mili — bucket khaali tha</p>
              )}
            </div>
          </div>

          {/* log */}
          <div className="mt-4 rounded-lg border border-line bg-surface px-3 py-2.5">
            <p className="eyebrow text-[9px] text-muted">pichli requests</p>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {log.length === 0 && <span className="font-mono text-[12px] text-muted">abhi koi request nahi — button dabao</span>}
              {log.map((r) => (
                <span
                  key={r.id}
                  className="rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase"
                  style={{
                    background: r.result === 'allowed' ? PASS_TINT : FAIL_TINT,
                    color: r.result === 'allowed' ? PASS : FAIL,
                  }}
                >
                  {r.result === 'allowed' ? '✓ 200' : '✗ 429'}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3.5">
          <SliderRow id="rl-cap" label="Bucket capacity" value={capacity} min={3} max={30} unit=" tokens" hint="ek saath kitna burst chalega" onChange={setCapacity} />
          <SliderRow id="rl-refill" label="Refill rate" value={refillPerSec} min={1} max={10} unit=" /s" hint="tokens kitni tez bharte hain" onChange={setRefillPerSec} />
          <div className="rounded-lg border border-line bg-surface px-3 py-2.5 text-[12px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Interview line:</span> &quot;Token bucket burst allow karta hai,
            leaky bucket nahi. Isliye APIs aksar token bucket use karti hain.&quot;
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Tokens abhi" value={tokens.toFixed(1)} sub={`${pct}% bhara`} tone={pct > 50 ? 'wire' : pct > 20 ? 'signal' : 'fail'} />
        <Stat label="Allowed" value={String(allowed)} tone="pass" sub="200 OK mili" />
        <Stat label="Rejected" value={String(rejected)} tone="fail" sub="429 Too Many" />
        <Stat label="Allow rate" value={`${allowed + rejected ? Math.round((allowed / (allowed + rejected)) * 100) : 0}%`} sub="kitne % andar gaye" tone="wire" />
      </div>
    </SimShell>
  )
}
