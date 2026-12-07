'use client'

import { useMemo, useState } from 'react'
import { FAIL, INK, MUTED, PASS, FAIL_TINT, SimShell, Stat, SURFACE, WIRE, WIRE_TINT, LINE, LINE_STRONG } from './ui'

const RING = 1000
const KEYS = ['user:42', 'session:9', 'order:100', 'cart:7', 'profile:3', 'msg:55', 'feed:12', 'like:88', 'pay:21', 'video:5'] as const

function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 10000) / 10
}

type Node = { id: string; pos: number; alive: boolean }

const INITIAL: Node[] = [
  { id: 'A', pos: 120, alive: true },
  { id: 'B', pos: 420, alive: true },
  { id: 'C', pos: 700, alive: true },
  { id: 'D', pos: 900, alive: true },
]

function ownerFor(keyPos: number, nodes: Node[], mode: 'ring' | 'modulo') {
  const alive = nodes.filter((n) => n.alive)
  if (alive.length === 0) return null
  if (mode === 'modulo') {
    const idx = Math.floor(keyPos) % alive.length
    return alive[idx].id
  }
  const sorted = [...alive].sort((a, b) => a.pos - b.pos)
  const found = sorted.find((n) => n.pos >= keyPos)
  return (found ?? sorted[0]).id
}

export default function ConsistentHashingSim() {
  const [nodes, setNodes] = useState<Node[]>(INITIAL)
  const [mode, setMode] = useState<'ring' | 'modulo'>('ring')
  const [withKey, setWithKey] = useState('user:42')

  const rows = useMemo(
    () =>
      KEYS.map((k) => {
        const pos = hash(k)
        const now = ownerFor(pos, nodes, mode)
        const allAlive = nodes.map((n) => ({ ...n, alive: true }))
        const baseline = ownerFor(pos, allAlive, mode)
        return { key: k, pos, now, baseline, moved: now !== baseline }
      }),
    [nodes, mode],
  )

  const movedCount = rows.filter((r) => r.moved).length
  const aliveCount = nodes.filter((n) => n.alive).length
  const keyPos = hash(withKey)
  const owner = ownerFor(keyPos, nodes, mode)

  const toggleNode = (id: string) =>
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, alive: !n.alive } : n)))

  const addNode = () => {
    if (nodes.length >= 6) return
    const used = new Set(nodes.map((n) => n.pos))
    let pos = 60
    while (used.has(pos) && pos < 990) pos += 37
    setNodes((p) => [...p, { id: String.fromCharCode(65 + p.length), pos, alive: true }])
  }

  const W = 640
  const H = 300
  const cx = W / 2
  const cy = H / 2 - 6
  const R = 108
  const polar = (p: number) => {
    const a = (p / RING) * Math.PI * 2 - Math.PI / 2
    // Round so server/client float serialization matches exactly (no hydration diff).
    return { x: Number((cx + Math.cos(a) * R).toFixed(2)), y: Number((cy + Math.sin(a) * R).toFixed(2)), a }
  }

  return (
    <SimShell
      eyebrow="simulator · consistent hashing"
      title="Ring par keys — node gaya to kitni keys hilengi?"
      right={
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setMode('ring')}
            aria-pressed={mode === 'ring'}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${mode === 'ring' ? 'bg-ink text-surface' : 'border border-line-strong text-ink-soft hover:border-wire hover:text-wire'}`}
          >
            Ring
          </button>
          <button
            type="button"
            onClick={() => setMode('modulo')}
            aria-pressed={mode === 'modulo'}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${mode === 'modulo' ? 'bg-ink text-surface' : 'border border-line-strong text-ink-soft hover:border-wire hover:text-wire'}`}
          >
            Modulo (purana)
          </button>
        </div>
      }
      footer={
        <p className="border-t border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-soft sm:px-5">
          <span className="font-semibold text-ink">Seekh:</span> Ring mein sirf padosi arc ki keys hilti hain
          (~1/N). Modulo mein node hatate hi <em>sab</em> keys ka hisaab badal jaata hai — poora cluster re-balance,
          jo production mein outage jaisa hai.
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Consistent hashing ring diagram">
            <circle cx={cx} cy={cy} r={R} fill="none" stroke={LINE_STRONG} strokeWidth="2" strokeDasharray="4 5" />
            <circle cx={cx} cy={cy} r={R * 0.62} fill="none" stroke={LINE} strokeWidth="1" />

            {nodes.map((n) => {
              const p = polar(n.pos)
              return (
                <g key={n.id}>
                  <circle cx={p.x} cy={p.y} r={26} fill={n.alive ? WIRE_TINT : FAIL_TINT} stroke={n.alive ? WIRE : FAIL} strokeWidth="2" />
                  <text x={p.x} y={p.y + 1} textAnchor="middle" fontSize="16" fontWeight="800" fill={n.alive ? INK : FAIL} style={{ fontFamily: 'var(--font-mono)' }}>
                    {n.id}
                  </text>
                  <text x={p.x} y={p.y + 40} textAnchor="middle" fontSize="10" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
                    {n.alive ? Math.round(n.pos) : 'down'}
                  </text>
                </g>
              )
            })}

            {KEYS.map((k) => {
              const p = polar(hash(k))
              const row = rows.find((r) => r.key === k)
              const fill = row?.moved ? FAIL : PASS
              return (
                <g key={k}>
                  <circle cx={p.x} cy={p.y} r={7} fill={fill} stroke={SURFACE} strokeWidth="2" />
                  <text x={p.x} y={p.y - 12} textAnchor="middle" fontSize="10" fontWeight="600" fill={row?.moved ? FAIL : MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
                    {k}
                  </text>
                </g>
              )
            })}

            <text x={cx} y={cy - 8} textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
              {withKey}
            </text>
            <text x={cx} y={cy + 12} textAnchor="middle" fontSize="12" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
              hash {Math.round(keyPos)} → <tspan fill={owner ? WIRE : FAIL} fontWeight="700">{owner ?? '—'}</tspan>
            </text>
          </svg>

          <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-muted">
            <span><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: PASS }} /> sahi node par</span>
            <span><span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: FAIL }} /> hil gayi (baseline se alag)</span>
            <span>dot = key on ring · bada circle = node</span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">Node upar/down — ring par click karo ya yahan</span>
            <div className="flex flex-wrap gap-1.5">
              {nodes.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => toggleNode(n.id)}
                  aria-pressed={n.alive}
                  className={`rounded-lg px-3 py-1.5 font-mono text-[13px] font-semibold transition-colors ${
                    n.alive ? 'border border-wire bg-wire-tint text-wire-deep' : 'border border-fail bg-fail-tint text-fail'
                  }`}
                >
                  {n.id} {n.alive ? '✓' : '✗ down'}
                </button>
              ))}
              <button
                type="button"
                onClick={addNode}
                disabled={nodes.length >= 6}
                className="rounded-lg border border-dashed border-line-strong px-3 py-1.5 text-[13px] text-ink-soft transition-colors hover:border-wire hover:text-wire disabled:opacity-40"
              >
                + node
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="ch-key" className="mb-1.5 block text-[13px] font-medium text-ink-soft">
              Key dekho — kahan land karegi?
            </label>
            <select
              id="ch-key"
              value={withKey}
              onChange={(e) => setWithKey(e.target.value)}
              className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 font-mono text-sm text-ink outline-none focus:ring-2 focus:ring-wire/40"
            >
              {KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg border border-line bg-surface px-3 py-2.5 text-[12px] leading-relaxed text-muted">
            <span className="font-semibold text-ink">Try karo:</span> ek node down karo. Ring mein ~2–3 keys
            hilengi. Phir Modulo dabao — wahi node band, dekho kitni hilti hain.
          </div>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Keys hili" value={`${movedCount}/${KEYS.length}`} tone={movedCount === 0 ? 'pass' : movedCount <= 3 ? 'signal' : 'fail'} sub={mode === 'ring' ? 'sirf padosi arc' : 'poora hisaab badla'} />
        <Stat label="Alive nodes" value={`${aliveCount}/${nodes.length}`} />
        <Stat label="Mode" value={mode === 'ring' ? 'Ring' : 'Modulo'} sub={mode === 'ring' ? 'clockwise pehla node' : 'hash % N'} tone="wire" />
        <Stat label="Owner" value={owner ?? '—'} sub={`${withKey} → ${owner ?? 'koi nahi'}`} tone={owner ? 'pass' : 'fail'} />
      </div>
    </SimShell>
  )
}
