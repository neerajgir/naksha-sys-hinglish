import type { Metadata } from 'next'
import Link from 'next/link'
import { getChapter } from '@/lib/content'
import { SIMULATORS, getSimulator } from '@/lib/simulators'
import { SimulatorView } from '@/components/simulator/SimulatorHost'

export const metadata: Metadata = {
  title: 'Simulators — system design, karke dekho',
  description:
    'Load balancer, caching, consistent hashing, queues, rate limiter aur scaling — animated simulators jinhe ghuma ke seekho.',
}

export default function SimulatorsPage() {
  const first = SIMULATORS[0]
  const firstMeta = getSimulator(first.id) ?? first

  return (
    <div className="mx-auto max-w-6xl px-5 py-10">
      <p className="eyebrow text-wire">simulator lab · harke dekho</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Padhna band. <span className="text-wire">Ghuma ke dekho.</span>
      </h1>
      <p className="mt-3 max-w-2xl text-[1.02rem] leading-relaxed text-ink-soft">
        Har simulator ek asli system ka chhota sa model hai: sliders ghumao, ek server maro, burst bhejo —
        aur dekho latency, queue aur hit-rate kaise badalta hai. Ye wahi concepts hain jo chapters mein
        padhe — bas ab haath se.
      </p>

      {/* quick nav */}
      <div className="mt-8 flex flex-wrap gap-2">
        {SIMULATORS.map((s) => (
          <a
            key={s.id}
            href={`#sim-${s.id}`}
            className="rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:border-wire hover:text-wire"
          >
            {s.title}
          </a>
        ))}
      </div>

      <div className="mt-8 space-y-16">
        {SIMULATORS.map((sim) => {
          const chapters = sim.chapterSlugs
            .map((slug) => getChapter(slug))
            .filter((c) => c !== null)
          return (
            <section key={sim.id} id={`sim-${sim.id}`} className="scroll-mt-32">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow" style={{ color: sim.accent }}>
                    {sim.eyebrow}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">{sim.title}</h2>
                  <p className="mt-1 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{sim.summary}</p>
                </div>
                {chapters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {chapters.map((c) => (
                      <Link
                        key={c.meta.slug}
                        href={`/chapters/${c.meta.slug}`}
                        className="rounded-full border border-line bg-surface px-3 py-1 font-mono text-[11px] text-ink-soft transition-colors hover:border-wire hover:text-wire"
                      >
                        ch {c.meta.number} · {c.meta.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <SimulatorView meta={sim} />
            </section>
          )
        })}
      </div>

      <p className="mt-16 border-t border-line pt-6 text-sm text-muted">
        Pehla simulator: <span className="font-semibold text-ink">{firstMeta.title}</span> — {firstMeta.summary}{' '}
        <Link href={`/chapters/${firstMeta.chapterSlugs[0] ?? 'scaling'}`} className="text-wire underline underline-offset-2">
          chapter padho →
        </Link>
      </p>
    </div>
  )
}
