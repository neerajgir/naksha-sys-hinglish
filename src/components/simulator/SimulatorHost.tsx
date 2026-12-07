'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import type { SimId, SimMeta } from '@/lib/simulators'
import RequestLifecycleSim from './RequestLifecycleSim'
import LoadBalancerSim from './LoadBalancerSim'
import CachingSim from './CachingSim'
import ConsistentHashingSim from './ConsistentHashingSim'
import MessageQueueSim from './MessageQueueSim'
import RateLimiterSim from './RateLimiterSim'
import ScalingSim from './ScalingSim'

const RENDERERS: Record<SimId, (props: { compact?: boolean }) => React.ReactNode> = {
  'request-lifecycle': RequestLifecycleSim,
  'load-balancing': LoadBalancerSim,
  caching: CachingSim,
  'consistent-hashing': ConsistentHashingSim,
  'message-queue': MessageQueueSim,
  'rate-limiter': RateLimiterSim,
  scaling: ScalingSim,
}

export function SimulatorView({ meta }: { meta: SimMeta }) {
  const Renderer = RENDERERS[meta.id]
  return <Renderer />
}

export default function SimulatorHost({
  sims,
  chapterSlug,
}: {
  sims: SimMeta[]
  chapterSlug?: string
}) {
  const [activeId, setActiveId] = useState<SimId>(sims[0]?.id ?? 'request-lifecycle')
  const active = useMemo(() => sims.find((s) => s.id === activeId) ?? sims[0], [sims, activeId])

  if (!active) return null
  const Renderer = RENDERERS[active.id]

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Simulators">
        {sims.map((s) => (
          <button
            key={s.id}
            id={`sim-tab-${s.id}`}
            type="button"
            role="tab"
            aria-selected={active.id === s.id}
            aria-controls="sim-panel"
            onClick={() => setActiveId(s.id)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              active.id === s.id
                ? 'bg-wire text-on-accent'
                : 'border border-line-strong bg-surface text-ink-soft hover:border-wire hover:text-wire'
            }`}
          >
            {s.title}
          </button>
        ))}
        <Link
          href="/simulators"
          className="ml-auto rounded-full border border-dashed border-line-strong px-3.5 py-1.5 text-[13px] text-muted transition-colors hover:border-wire hover:text-wire"
        >
          saare simulators →
        </Link>
      </div>

      <p className="mb-3 text-[13px] leading-relaxed text-muted">
        <span className="font-semibold text-ink">{active.title}</span> — {active.summary}
        {chapterSlug && (
          <>
            {' '}Is chapter ke liye best fit.
          </>
        )}
      </p>

      <div id="sim-panel" role="tabpanel" aria-labelledby={`sim-tab-${active.id}`} aria-label={active.title}>
        <Renderer compact />
      </div>
    </div>
  )
}
