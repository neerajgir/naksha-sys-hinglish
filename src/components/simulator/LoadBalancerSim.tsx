'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { FAIL, FAIL_TINT, INK, LINE, LINE_STRONG, MUTED, PlayButton, Segmented, SimShell, SliderRow, Stat, SURFACE, WIRE, WIRE_TINT, jitter } from './ui'

type Policy = 'round-robin' | 'least-connections' | 'weighted'
type Packet = { id: number; t0: number; server: number | null; doneAt: number; failed: boolean }
type ServerState = { inflight: number; total: number; failed: number; down: boolean; weight: number }

const SERVICE_MS = 900

export default function LoadBalancerSim() {
  const [playing, setPlaying] = useState(true)
  const [policy, setPolicy] = useState<Policy>('round-robin')
  const [rps, setRps] = useState(3)
  const [serverCount, setServerCount] = useState(3)
  const [downIdx, setDownIdx] = useState(-1)
  const [packets, setPackets] = useState<Packet[]>([])
  const [tick, setTick] = useState(0)
  const idRef = useRef(1)
  const rrRef = useRef(0)
  const startRef = useRef<number | null>(null)
  const lastRef = useRef(0)

  // per-server lifetime totals — plain state so renders stay pure
  const [serverStats, setServerStats] = useState<ServerState[]>(() =>
    Array.from({ length: 5 }, (_, i) => ({
      inflight: 0,
      total: 0,
      failed: 0,
      down: false,
      weight: [3, 2, 1, 1, 1][i] ?? 1,
    })),
  )
  const serverStatsRef = useRef(serverStats)
  useEffect(() => {
    serverStatsRef.current = serverStats
  }, [serverStats])
  const downSet = useMemo(() => new Set(downIdx >= 0 ? [downIdx] : []), [downIdx])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    const loop = (t: number) => {
      if (startRef.current === null) startRef.current = t
      const now = t - startRef.current
      const interval = 1000 / Math.max(rps, 0.1)
      if (now - lastRef.current >= interval) {
        lastRef.current = now
        const serversNow = serverStatsRef.current.slice(0, serverCount)
        const alive = serversNow
          .map((s, i) => ({ s, i }))
          .filter(({ i, s }) => !(downSet.has(i) || s.down))
        let chosen: number | null = null
        if (alive.length > 0) {
          if (policy === 'round-robin') {
            const idx = alive[rrRef.current % alive.length].i
            rrRef.current += 1
            chosen = idx
          } else if (policy === 'least-connections') {
            chosen = alive.reduce((best, cur) => (cur.s.inflight < best.s.inflight ? cur : best)).i
          } else {
            const pool: number[] = []
            alive.forEach(({ i }) => {
              for (let k = 0; k < (serversNow[i]?.weight ?? 1); k++) pool.push(i)
            })
            chosen = pool[Math.floor(Math.random() * pool.length)] ?? null
          }
        }
        const id = idRef.current++
        const failed = chosen === null
        if (chosen !== null) {
          setServerStats((prev) =>
            prev.map((s, i) => (i === chosen ? { ...s, total: s.total + 1, inflight: s.inflight + 1 } : s)),
          )
        } else {
          setServerStats((prev) => prev.map((s, i) => (i === 0 ? { ...s, failed: s.failed + 1 } : s)))
        }
        setPackets((p) =>
          [
            ...p,
            { id, t0: now, server: chosen, doneAt: now + SERVICE_MS, failed },
          ].slice(-40),
        )
      }
      setTick(now)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, rps, serverCount, policy, downSet])

  // expire finished packets — derive counts from packets + tick, no effect needed
  const finishedNow = packets.filter((p) => tick >= p.doneAt && p.server !== null && !p.failed)
  const expiredIds = new Set(finishedNow.map((p) => p.id))
  const visiblePackets = packets.filter((p) => !expiredIds.has(p.id) && tick < p.doneAt + 400)

  const finishedKey = finishedNow.map((p) => p.id).join(',')
  const finishedIdsRef = useRef('')
  useEffect(() => {
    if (!finishedKey || finishedIdsRef.current === finishedKey) return
    finishedIdsRef.current = finishedKey
    const ids = new Set(finishedKey.split(',').map(Number))
    const finished = packets.filter((p) => ids.has(p.id))
    setServerStats((prev) =>
      prev.map((s, i) => {
        const dec = finished.filter((p) => p.server === i).length
        return dec ? { ...s, inflight: Math.max(0, s.inflight - dec) } : s
      }),
    )
    setPackets((p) => p.filter((x) => !ids.has(x.id)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishedKey])

  const packetsToRender = visiblePackets.length ? visiblePackets : packets
  const servers = serverStats.slice(0, serverCount).map((s, i) => ({ ...s, down: downSet.has(i) || s.down }))
  const live = packets.filter((p) => !p.failed)
  const failedCount = packets.filter((p) => p.failed).length
  const doneCount = servers.reduce((s, x) => s + x.total, 0)
  const maxInflight = Math.max(3, ...servers.map((s) => s.inflight))

  const reset = () => {
    setPackets([])
    setServerStats((prev) => prev.map((s) => ({ ...s, inflight: 0, total: 0, failed: 0 })))
    idRef.current = 1
    rrRef.current = 0
    startRef.current = null
    lastRef.current = 0
  }

  /* eslint-disable react-hooks/set-state-in-effect -- config change reset is intentional */
  useEffect(() => {
    reset()
  }, [serverCount, policy])
  /* eslint-enable react-hooks/set-state-in-effect */

  const W = 640
  const H = 300
  const clientX = 70
  const lbX = 215
  const srvX = 470
  const srvY = (i: number) => 46 + i * ((H - 92) / Math.max(serverCount - 1, 1))

  return (
    <SimShell
      eyebrow="simulator · load balancing"
      title="Traffic police — kaunsi request kahan jaayegi?"
      right={
        <div className="flex items-center gap-2">
          <PlayButton playing={playing} onToggle={() => setPlaying((v) => !v)} label="Chalao" />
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
          <span className="font-semibold text-ink">Seekh:</span> LB health-check se down server ko khud hata deta hai —
          upar kisi server ko &quot;down&quot; karke dekho. Saare down = 503, yahi single point of failure hai.
        </p>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Load balancer diagram">
        {/* client */}
        <rect x={clientX - 52} y={H / 2 - 30} width={104} height={60} rx="12" fill={WIRE_TINT} stroke={WIRE} strokeWidth="1.5" />
        <text x={clientX} y={H / 2 + 1} textAnchor="middle" fontSize="15" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
          clients
        </text>
        <text x={clientX} y={H / 2 + 20} textAnchor="middle" fontSize="11" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
          {rps} req/s
        </text>

        {/* lb */}
        <rect x={lbX - 58} y={H / 2 - 34} width={116} height={68} rx="12" fill={SURFACE} stroke={INK} strokeWidth="1.5" />
        <text x={lbX} y={H / 2 - 4} textAnchor="middle" fontSize="14" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
          load bal.
        </text>
        <text x={lbX} y={H / 2 + 14} textAnchor="middle" fontSize="11" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
          {policy === 'round-robin' ? 'round-robin' : policy === 'least-connections' ? 'least-conn' : 'weighted'}
        </text>
        <path d={`M${clientX + 52} ${H / 2} H${lbX - 58}`} stroke={WIRE} strokeWidth="1.5" strokeDasharray="6 5" className="hero-wire" fill="none" />

        {/* servers */}
        {servers.map((s, i) => {
          const y = srvY(i)
          const down = s.down
          return (
            <g key={i}>
              <path
                d={`M${lbX + 58} ${H / 2} C ${lbX + 130} ${H / 2}, ${srvX - 130} ${y}, ${srvX - 66} ${y}`}
                stroke={down ? FAIL : WIRE}
                strokeWidth="1.5"
                strokeDasharray="6 5"
                opacity={down ? 0.5 : 0.9}
                fill="none"
              />
              <rect x={srvX - 66} y={y - 28} width={132} height={56} rx="10" fill={down ? FAIL_TINT : SURFACE} stroke={down ? FAIL : INK} strokeWidth="1.5" />
              <text x={srvX} y={y - 8} textAnchor="middle" fontSize="14" fontWeight="700" fill={down ? FAIL : INK} style={{ fontFamily: 'var(--font-mono)' }}>
                app {i + 1}
              </text>
              <text x={srvX} y={y + 10} textAnchor="middle" fontSize="11" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
                {down ? '✗ DOWN' : `${s.inflight} active · ${s.total} done`}
              </text>
              <rect x={srvX - 66} y={y + 34} width={132} height={6} rx="3" fill={LINE} />
              <rect
                x={srvX - 66}
                y={y + 34}
                width={Math.min(132, (s.inflight / maxInflight) * 132)}
                height={6}
                rx="3"
                fill={down ? FAIL : WIRE}
                style={{ transition: 'width 300ms' }}
              />
              <button
                type="button"
                onClick={() => setDownIdx(downIdx === i ? -1 : i)}
                aria-pressed={down}
                className="cursor-pointer"
              >
                <rect x={srvX + 34} y={y - 46} width={64} height={20} rx="10" fill={down ? FAIL : SURFACE} stroke={down ? FAIL : LINE_STRONG} strokeWidth="1" />
                <text x={srvX + 66} y={y - 32} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={down ? 'var(--color-fail-tint)' : MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
                  {down ? 'DOWN' : 'kill'}
                </text>
              </button>
            </g>
          )
        })}

        {/* packets */}
        {packetsToRender.map((p) => {
          if (p.failed) {
            return (
              <g key={p.id}>
                <circle cx={lbX} cy={H / 2 + jitter(p.id, 1) * 30 - 15} r="6" fill={FAIL} />
                <text x={lbX + 16} y={H / 2 - 18} fontSize="11" fill={FAIL} style={{ fontFamily: 'var(--font-mono)' }}>
                  503
                </text>
              </g>
            )
          }
          const prog = Math.min(1, (tick - p.t0) / SERVICE_MS)
          const y = srvY(p.server ?? 0)
          const x1 = clientX + 52
          const x2 = lbX - 58
          const x3 = srvX - 66
          let x: number
          let yy: number
          if (prog < 0.3) {
            const t = prog / 0.3
            x = x1 + (x2 - x1) * t
            yy = H / 2
          } else if (prog < 0.6) {
            const t = (prog - 0.3) / 0.3
            x = lbX + 58 + (x3 - (lbX + 58)) * t
            yy = H / 2 + (y - H / 2) * t * t * (3 - 2 * t)
          } else {
            x = x3
            yy = y
          }
          return <circle key={p.id} cx={x} cy={yy} r="6" fill={p.server !== null && downSet.has(p.server) ? FAIL : WIRE} opacity={0.9} />
        })}
        {live.length === 0 && failedCount === 0 && (
          <text x={W / 2} y={H - 8} textAnchor="middle" fontSize="12" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
            ▶ chalao — requests behne lagenge
          </text>
        )}
      </svg>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Segmented
          label="Policy"
          value={policy}
          onChange={(v) => setPolicy(v)}
          options={[
            { value: 'round-robin', label: 'Round-robin' },
            { value: 'least-connections', label: 'Least-conn' },
            { value: 'weighted', label: 'Weighted' },
          ]}
        />
        <SliderRow id="lb-rps" label="Request rate" value={rps} min={1} max={8} unit=" /s" hint="har server ~1 req/s sambhalta hai" onChange={setRps} />
        <SliderRow id="lb-servers" label="App servers" value={serverCount} min={1} max={5} onChange={setServerCount} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Done" value={String(doneCount)} sub="successfully served" tone="pass" />
        <Stat label="Failed (503)" value={String(failedCount + servers.reduce((s, x) => s + x.failed, 0))} sub="koi server alive nahi" tone="fail" />
        <Stat label="Alive servers" value={`${servers.filter((s) => !s.down).length}/${serverCount}`} />
        <Stat label="Policy" value={policy === 'round-robin' ? 'RR' : policy === 'least-connections' ? 'LC' : 'WRR'} sub="traffic split rule" tone="wire" />
      </div>
    </SimShell>
  )
}
