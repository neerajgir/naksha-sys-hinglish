'use client'

import { useMemo, useState } from 'react'
import { Bar, INK, SimShell, SliderRow, Stat, SURFACE, ToggleRow, WIRE, WIRE_TINT, SIGNAL_TINT, SIGNAL } from './ui'

type Hop = { id: string; label: string; ms: number; color: string; note: string }

function fmtMs(ms: number) {
  if (ms >= 1000) return `${(ms / 1000).toFixed(ms >= 10000 ? 0 : 1)} s`
  return `${Math.round(ms)} ms`
}

export default function RequestLifecycleSim({ compact = false }: { compact?: boolean }) {
  const [rtt, setRtt] = useState(30)
  const [cached, setCached] = useState(true)
  const [serverMs, setServerMs] = useState(10)
  const [dbMs, setDbMs] = useState(15)
  const [slowQuery, setSlowQuery] = useState(false)
  const [files, setFiles] = useState(40)

  const hops: Hop[] = useMemo(() => {
    const db = slowQuery ? 400 : dbMs
    const dns = cached ? 0 : 20
    const connect = 2 * rtt
    const request = rtt + serverMs + db
    const download = Math.round(files * 3 + 20)
    return [
      { id: 'dns', label: 'DNS lookup', ms: dns, color: 'var(--color-wire-deep)', note: cached ? 'cache se' : 'resolver se poochha' },
      { id: 'connect', label: 'TCP + TLS handshake', ms: connect, color: WIRE, note: '2 round trips' },
      { id: 'request', label: 'Request + server + DB', ms: request, color: 'var(--color-pass)', note: `server ${serverMs} + DB ${db}` },
      { id: 'download', label: `Download (${files} files)`, ms: download, color: SIGNAL, note: 'HTTP/2 ek hi connection' },
    ]
  }, [rtt, cached, serverMs, dbMs, slowQuery, files])

  const total = hops.reduce((s, h) => s + h.ms, 0)
  const network = (hops[0]?.ms ?? 0) + (hops[1]?.ms ?? 0) + rtt
  const work = total - network

  return (
    <SimShell
      eyebrow="simulator · request lifecycle"
      title="Ek page load mein time kahan jaata hai?"
      right={
        <span className="font-mono text-xs text-muted">
          total <span className="font-bold tabular-nums text-ink">{fmtMs(total)}</span>
        </span>
      }
      footer={
        <p className="border-t border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-soft sm:px-5">
          <span className="font-semibold text-ink">Seekh:</span> {network} ms network wait hai, sirf {work} ms asli kaam
          (server + DB). Distance (RTT) badhao — total utna hi badhega, chahe server kitna bhi fast ho.
          Slow query on karo: network same, page phir bhi slow.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 space-y-3">
          {hops.map((h) => (
            <div key={h.id}>
              <div className="mb-1 flex items-baseline justify-between gap-2">
                <span className="text-[13px] font-medium text-ink">
                  {h.label} <span className="font-normal text-muted">· {h.note}</span>
                </span>
                <span className="font-mono text-[13px] font-semibold tabular-nums text-ink">{fmtMs(h.ms)}</span>
              </div>
              <Bar value={h.ms} max={Math.max(total, 1)} color={h.color} height={10} />
            </div>
          ))}

          <div className="flex flex-wrap gap-x-6 gap-y-1 pt-1 text-[12px] text-muted">
            <span>
              network wait <span className="font-mono font-semibold text-wire tabular-nums">{fmtMs(network)}</span>
            </span>
            <span>
              asli kaam <span className="font-mono font-semibold text-pass tabular-nums">{fmtMs(work)}</span>
            </span>
            <span>
              network hissa <span className="font-mono font-semibold text-ink tabular-nums">{total ? Math.round((network / total) * 100) : 0}%</span>
            </span>
          </div>

          {/* hop diagram */}
          <svg viewBox="0 0 640 92" className="mt-2 w-full" role="img" aria-label="Browser se database tak request ka safar">
            {([
              ['browser', 70, WIRE_TINT, WIRE],
              ['DNS', 210, SURFACE, INK],
              ['server', 350, SURFACE, INK],
              ['database', 490, SIGNAL_TINT, SIGNAL],
            ] as const).map(([label, x, fill, stroke], i) => (
              <g key={label}>
                {i < 3 && (
                  <path d={`M${x + 62} 46 H${[210, 350, 490][i] - 62}`} stroke={WIRE} strokeWidth="1.5" strokeDasharray="6 5" className="hero-wire" fill="none" />
                )}
                <rect x={x - 62} y={20} width={124} height={52} rx="10" fill={fill} stroke={stroke} strokeWidth="1.5" />
                <text x={x} y={52} textAnchor="middle" fontSize="14" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
                  {label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="space-y-3.5">
          <SliderRow id="rl-rtt" label="Round-trip time (RTT)" value={rtt} min={5} max={250} step={5} unit=" ms" hint="5 = paas wala region, 200 = intercontinental" onChange={setRtt} />
          <SliderRow id="rl-server" label="Server compute" value={serverMs} min={1} max={100} unit=" ms" onChange={setServerMs} />
          <SliderRow id="rl-db" label="DB query time" value={dbMs} min={1} max={100} unit=" ms" onChange={setDbMs} />
          <SliderRow id="rl-files" label="Page files (images, CSS, JS)" value={files} min={1} max={80} onChange={setFiles} />
          <ToggleRow id="rl-dns" label="DNS cached" checked={cached} hint="TTL ke andar repeat visit" onChange={setCached} />
          <ToggleRow id="rl-slow" label="Slow query (400 ms)" checked={slowQuery} hint="bina index ke ORDER BY jaisa" onChange={setSlowQuery} />
        </div>
      </div>

      {!compact && (
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat label="DNS" value={fmtMs(hops[0]?.ms ?? 0)} sub={cached ? 'cache hit — 0 ms' : 'resolver lookup'} />
          <Stat label="Connect" value={fmtMs(hops[1]?.ms ?? 0)} sub="2 round trips" tone="wire" />
          <Stat label="Request" value={fmtMs(hops[2]?.ms ?? 0)} sub={slowQuery ? 'DB 400 ms — scanning' : 'server + DB'} tone={slowQuery ? 'fail' : 'pass'} />
          <Stat label="Total" value={fmtMs(total)} sub={`${Math.round((network / Math.max(total, 1)) * 100)}% network wait`} tone="signal" />
        </div>
      )}
    </SimShell>
  )
}
