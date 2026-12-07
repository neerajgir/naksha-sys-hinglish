'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MUTED, PASS, PASS_TINT, SIGNAL, SimShell, SliderRow, Stat, ToggleRow, WIRE, WIRE_TINT, SIGNAL_TINT, LINE } from './ui'

type Entry = { key: string; expiresAt: number; size: number; hot: boolean }
type LogRow = { id: number; key: string; result: 'hit' | 'miss' | 'evict' | 'bypass'; at: number }

const KEYS = Array.from({ length: 12 }, (_, i) => `k${i + 1}`)

function zipf(size: number, hotShare: number) {
  // hotShare = share of traffic going to the 3 hottest keys
  const weights = KEYS.map((_, i) => (i < 3 ? hotShare / 3 : (1 - hotShare) / (KEYS.length - 3)))
  const r = Math.random()
  let acc = 0
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i]
    if (r <= acc) return KEYS[i]
  }
  return KEYS[KEYS.length - 1]
}

export default function CachingSim() {
  const [playing, setPlaying] = useState(true)
  const [cacheOn, setCacheOn] = useState(true)
  const [ttl, setTtl] = useState(10)
  const [hotShare, setHotShare] = useState(0.6)
  const [capacity, setCapacity] = useState(6)
  const [tick, setTick] = useState(0)
  const [cache, setCache] = useState<Map<string, Entry>>(new Map())
  const [log, setLog] = useState<LogRow[]>([])
  const [stats, setStats] = useState({ hits: 0, misses: 0, bypass: 0, dbMsTotal: 0 })
  const idRef = useRef(1)
  const startRef = useRef<number | null>(null)
  const lastRef = useRef(0)

  const step = useCallback(() => {
    const now = performance.now()
    if (startRef.current === null) startRef.current = now
    const t = (now - startRef.current) / 1000
    setTick(t)
    const key = zipf(KEYS.length, hotShare)
    const entry = cache.get(key)
    const fresh = entry && entry.expiresAt > t

    if (!cacheOn) {
      setStats((s) => ({ ...s, bypass: s.bypass + 1, dbMsTotal: s.dbMsTotal + 120 }))
      setLog((l) => [{ id: idRef.current++, key, result: 'bypass' as const, at: t }, ...l].slice(0, 9))
      return
    }
    if (fresh) {
      setStats((s) => ({ ...s, hits: s.hits + 1 }))
      setLog((l) => [{ id: idRef.current++, key, result: 'hit' as const, at: t }, ...l].slice(0, 9))
      return
    }
    // miss → DB 120ms, store in cache
    setStats((s) => ({ ...s, misses: s.misses + 1, dbMsTotal: s.dbMsTotal + 120 }))
    setLog((l) => [{ id: idRef.current++, key, result: 'miss' as const, at: t }, ...l].slice(0, 9))
    setCache((prev) => {
      const next = new Map(prev)
      next.delete(key)
      next.set(key, { key, expiresAt: t + ttl, size: 1, hot: KEYS.indexOf(key) < 3 })
      while (next.size > capacity) {
        const oldest = next.keys().next().value
        if (oldest === undefined) break
        next.delete(oldest)
      }
      return next
    })
  }, [cacheOn, hotShare, ttl, capacity, cache])

  useEffect(() => {
    if (!playing) return
    const iv = window.setInterval(step, 700)
    return () => window.clearInterval(iv)
  }, [playing, step])

  // expire stale entries visually — derived during render, cleanup on next step
  const liveCache = useMemo(() => {
    const next = new Map(cache)
    for (const [k, v] of cache) {
      if (v.expiresAt <= tick) next.delete(k)
    }
    return next
  }, [cache, tick])

  const reset = () => {
    setCache(new Map())
    setLog([])
    setStats({ hits: 0, misses: 0, bypass: 0, dbMsTotal: 0 })
    idRef.current = 1
    startRef.current = null
    lastRef.current = 0
  }

  const totalReq = stats.hits + stats.misses + stats.bypass
  const hitRate = totalReq ? Math.round(((stats.hits + (stats.misses === 0 && stats.bypass === 0 ? 0 : 0)) / totalReq) * 100) : 0
  const served = totalReq
  const avgLatency = served ? Math.round(stats.dbMsTotal / served) : 0
  const entries = useMemo(() => [...liveCache.values()].sort((a, b) => KEYS.indexOf(a.key) - KEYS.indexOf(b.key)), [liveCache])

  return (
    <SimShell
      eyebrow="simulator · caching"
      title="Cache hit ya miss — DB kitna roye?"
      right={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((v) => !v)}
            aria-pressed={playing}
            className={`shrink-0 rounded-lg px-3.5 py-2 font-display text-sm font-semibold transition-colors ${
              playing ? 'border border-line-strong bg-surface text-ink hover:border-wire hover:text-wire' : 'bg-wire text-on-accent hover:bg-wire-deep'
            }`}
          >
            {playing ? '❚❚ Ruko' : '▶ Chalao'}
          </button>
          <button
            type="button"
            onClick={reset}
            className="shrink-0 rounded-lg border border-line-strong px-3 py-2 text-sm text-ink-soft transition-colors hover:border-wire hover:text-wire"
          >
            ↺ Reset
          </button>
        </div>
      }
      footer={
        <p className="border-t border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-soft sm:px-5">
          <span className="font-semibold text-ink">Seekh:</span> 80% traffic aksar 20% hot keys se aata hai — cache wahi
          sambhalta hai. TTL chhota karo: hit rate girta hai. Hot share badhao: cache aur kaam ka.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[12px] text-muted">
            <span>
              cache size <span className="font-semibold tabular-nums text-ink">{liveCache.size}/{capacity}</span>
            </span>
            <span>
              hit rate <span className="font-semibold tabular-nums" style={{ color: PASS }}>{hitRate}%</span>
            </span>
            <span>
              avg DB time <span className="font-semibold text-ink tabular-nums">{avgLatency} ms/req</span>
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {KEYS.map((k) => {
              const e = liveCache.get(k)
              const hot = KEYS.indexOf(k) < 3
              const active = log[0]?.key === k
              return (
                <div
                  key={k}
                  className={`rounded-lg border px-2 py-2.5 text-center transition-all duration-300 ${
                    e ? 'border-pass bg-pass-tint' : 'bg-surface'
                  } ${active ? 'ring-2 ring-wire/40' : ''}`}
                  style={{ borderColor: e ? undefined : hot ? SIGNAL : LINE }}
                >
                  <p className="font-mono text-[13px] font-bold text-ink">{k}</p>
                  <p className="mt-0.5 font-mono text-[10px] leading-tight" style={{ color: e ? PASS : MUTED }}>
                    {e ? `TTL ${Math.max(0, Math.ceil(e.expiresAt - tick))}s` : cacheOn ? 'miss → DB' : 'no cache'}
                  </p>
                  {hot && <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wide text-signal">hot</p>}
                </div>
              )
            })}
          </div>

          <ul className="mt-3 space-y-1" aria-label="Recent cache activity">
            {log.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center gap-2 font-mono text-[12px]">
                <span className="tabular-nums text-muted">{r.at.toFixed(1)}s</span>
                <span className="font-semibold text-ink">{r.key}</span>
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                  style={{
                    background: r.result === 'hit' ? PASS_TINT : r.result === 'miss' ? SIGNAL_TINT : WIRE_TINT,
                    color: r.result === 'hit' ? PASS : r.result === 'miss' ? SIGNAL : WIRE,
                  }}
                >
                  {r.result}
                </span>
                <span className="text-muted">{r.result === 'hit' ? '~1 ms' : r.result === 'miss' ? 'DB 120 ms' : 'direct DB'}</span>
              </li>
            ))}
            {log.length === 0 && <li className="font-mono text-[12px] text-muted">▶ chalao — requests aane lagengi</li>}
          </ul>

          <div className="mt-4 flex h-2 overflow-hidden rounded-full" role="img" aria-label={`Hit ${stats.hits}, miss ${stats.misses}, bypass ${stats.bypass}`}>
            <div className="bg-pass transition-all duration-500" style={{ width: `${served ? (stats.hits / served) * 100 : 0}%` }} />
            <div className="bg-signal transition-all duration-500" style={{ width: `${served ? (stats.misses / served) * 100 : 0}%` }} />
            <div className="bg-wire transition-all duration-500" style={{ width: `${served ? (stats.bypass / served) * 100 : 0}%` }} />
          </div>
          <div className="mt-1 flex gap-4 font-mono text-[10px] text-muted">
            <span><span className="inline-block h-2 w-2 rounded-sm bg-pass" /> hit {stats.hits}</span>
            <span><span className="inline-block h-2 w-2 rounded-sm bg-signal" /> miss {stats.misses}</span>
            <span><span className="inline-block h-2 w-2 rounded-sm bg-wire" /> bypass {stats.bypass}</span>
          </div>
        </div>

        <div className="space-y-3.5">
          <ToggleRow id="cache-on" label="Cache ON" checked={cacheOn} hint="OFF = har request seedha DB" onChange={setCacheOn} />
          <SliderRow id="cache-ttl" label="TTL" value={ttl} min={3} max={30} unit=" s" hint="kitni der entry zinda rahegi" onChange={setTtl} />
          <SliderRow id="cache-hot" label="Hot keys ka hissa" value={Math.round(hotShare * 100)} min={10} max={95} unit="%" hint="3 hot keys par kitna % traffic" onChange={(v) => setHotShare(v / 100)} />
          <SliderRow id="cache-cap" label="Cache capacity" value={capacity} min={2} max={12} unit=" keys" hint="zyada = kam eviction" onChange={setCapacity} />
          <p className="text-[12px] leading-relaxed text-muted">
            Ek miss = 120 ms DB query. Ek hit = ~1 ms. Hit rate 90% matlab DB load 10× kam.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Hit rate" value={`${hitRate}%`} sub="cache se serve" tone="pass" />
        <Stat label="DB queries" value={String(stats.misses + stats.bypass)} sub="miss + bypass" tone={stats.misses + stats.bypass > 20 ? 'fail' : 'ink'} />
        <Stat label="Entries" value={`${entries.length}/${capacity}`} sub="abhi cache mein" />
        <Stat label="Requests" value={String(totalReq)} sub="is session mein" tone="wire" />
      </div>
    </SimShell>
  )
}
