'use client'

import { useEffect, useState } from 'react'

/**
 * The scaling story as a living blueprint: single server → load balancer →
 * cache layer → db replicas. Cycles through 4 stages; static when the user
 * prefers reduced motion.
 */

type Box = { id: string; x: number; y: number; w: number; h: number; label: string; sub?: string; from: number; until?: number }
type Wire = { id: string; d: string; from: number; until?: number }

const BOXES: Box[] = [
  { id: 'clients', x: 12, y: 132, w: 88, h: 44, label: 'clients', sub: '10⁶ users', from: 0 },
  { id: 'single', x: 264, y: 132, w: 88, h: 44, label: 'server', sub: 'single', from: 0, until: 0 },
  { id: 'lb', x: 148, y: 132, w: 84, h: 44, label: 'load bal.', sub: 'nginx', from: 1 },
  { id: 'srv1', x: 278, y: 74, w: 84, h: 44, label: 'app ×1', from: 1 },
  { id: 'srv2', x: 278, y: 190, w: 84, h: 44, label: 'app ×2', from: 1 },
  { id: 'cache', x: 424, y: 74, w: 88, h: 44, label: 'cache', sub: 'redis', from: 2 },
  { id: 'db', x: 424, y: 190, w: 88, h: 44, label: 'db', sub: 'primary', from: 2 },
  { id: 'rep1', x: 556, y: 138, w: 84, h: 44, label: 'replica', sub: 'read ×1', from: 3 },
  { id: 'rep2', x: 556, y: 230, w: 84, h: 44, label: 'replica', sub: 'read ×2', from: 3 },
]

const WIRES: Wire[] = [
  { id: 'w0', d: 'M100 154 H144', from: 0, until: 0 },
  { id: 'w1', d: 'M100 154 H144', from: 1 },
  { id: 'w2', d: 'M232 154 H256 V96 H274', from: 1 },
  { id: 'w3', d: 'M232 154 H256 V212 H274', from: 1 },
  { id: 'w4', d: 'M362 96 H420', from: 2 },
  { id: 'w5', d: 'M362 212 H420', from: 2 },
  { id: 'w6', d: 'M468 118 V186', from: 2 },
  { id: 'w7', d: 'M512 212 H534 V160 H552', from: 3 },
  { id: 'w8', d: 'M512 212 H534 V252 H552', from: 3 },
]

const STAGES = [
  { n: '01', title: 'Single server', note: 'ek box, sab kuch andar — pehle 1K users tak' },
  { n: '02', title: 'Horizontal scaling', note: 'load balancer + app servers — traffic badhi, machines badhin' },
  { n: '03', title: 'Cache layer', note: 'hot reads cache se — database ka load gaya neeche' },
  { n: '04', title: 'DB replicas', note: 'reads replicas par gaye — ab millions tak scale' },
]

function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export default function ScalingHero() {
  // Start at stage 0 on every render path (SSR included); the interval below
  // advances it. Reduced-motion users stay on stage 0 (single-server frame).
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const t = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 2400)
    return () => clearInterval(t)
  }, [])

  const active = STAGES[stage]

  return (
    <div className="grid-paper relative overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-2.5">
        <span className="eyebrow text-wire">blueprint · scaling</span>
        <div className="flex gap-1.5" aria-hidden="true">
          {STAGES.map((s, i) => (
            <span
              key={s.n}
              className={`h-1.5 w-5 rounded-full transition-colors duration-300 ${
                i === stage ? 'bg-signal' : 'bg-line-strong'
              }`}
            />
          ))}
        </div>
      </div>

      <svg
        viewBox="0 0 660 300"
        className="w-full"
        role="img"
        aria-label={`Scaling diagram, stage ${active.n}: ${active.title}`}
      >
        {WIRES.filter((w) => w.from <= stage && (w.until === undefined || stage <= w.until)).map((w) => (
          <path
            key={w.id}
            d={w.d}
            fill="none"
            stroke="var(--color-wire)"
            strokeWidth="1.5"
            opacity="0.75"
            className="hero-wire"
          />
        ))}

        {BOXES.filter((b) => b.from <= stage && (b.until === undefined || stage <= b.until)).map((b, i) => {
          const isClient = b.id === 'clients'
          const isStore = b.id === 'cache' || b.id === 'db' || b.id.startsWith('rep')
          const fill = isClient ? 'var(--color-wire-tint)' : isStore ? 'var(--color-signal-tint)' : 'var(--color-surface)'
          const stroke = isClient ? 'var(--color-wire)' : isStore ? 'var(--color-signal)' : 'var(--color-ink)'
          return (
            <g
              key={b.id}
              className="hero-node"
              style={{ animationDelay: `${Math.min(i * 70, 400)}ms` }}
            >
              <rect
                x={b.x}
                y={b.y}
                width={b.w}
                height={b.h}
                rx="7"
                fill={fill}
                stroke={stroke}
                strokeWidth="1.5"
              />
              <text
                x={b.x + b.w / 2}
                y={b.sub ? b.y + b.h / 2 - 3 : b.y + b.h / 2 + 4}
                textAnchor="middle"
                style={{ fontFamily: 'var(--font-mono)' }}
                fontSize="12"
                fontWeight="600"
                fill="var(--color-ink)"
              >
                {b.label}
              </text>
              {b.sub && (
                <text
                  x={b.x + b.w / 2}
                  y={b.y + b.h / 2 + 12}
                  textAnchor="middle"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  fontSize="9.5"
                  fill="var(--color-muted)"
                >
                  {b.sub}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <div className="flex items-baseline gap-3 border-t border-line/70 px-4 py-3">
        <span className="font-mono text-xs font-semibold text-signal">stage {active.n}</span>
        <span className="font-display text-sm font-bold text-ink">{active.title}</span>
        <span className="hidden text-xs text-muted sm:inline">— {active.note}</span>
      </div>
    </div>
  )
}
