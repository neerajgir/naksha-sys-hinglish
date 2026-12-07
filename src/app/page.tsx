import Link from 'next/link'
import { getCurriculum, getStats } from '@/lib/content'
import ScalingHero from '@/components/ScalingHero'
import RouteMap from '@/components/RouteMap'

export default function Home() {
  const curriculum = getCurriculum()
  const stats = getStats()

  const heroStats = [
    { value: String(stats.chapters), label: 'chapters' },
    { value: String(stats.images), label: 'diagrams' },
    { value: String(stats.quiz), label: 'quiz questions' },
    { value: String(stats.challenges), label: 'coding tasks' },
  ]

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14 lg:py-20">
          <div>
            <p className="eyebrow text-wire">
              naksha · {stats.chapters} chapters · hinglish
            </p>
            <h1 className="mt-4 font-display text-[2.6rem] font-bold leading-[1.06] tracking-tight text-ink sm:text-5xl">
              Zero se millions tak — system design,{' '}
              <span className="text-wire">Hinglish</span> mein.
            </h1>
            <p className="mt-5 max-w-xl text-[1.06rem] leading-relaxed text-ink-soft">
              Poora curriculum ek hi jagah: Hinglish theory, original diagrams, runnable JS
              implementations, hands-on tasks aur practice questions — beginner se advanced tak,
              ekdum seedha raasta.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href={`/chapters/${curriculum.chapters[0]?.slug ?? ''}`}
                className="rounded-lg bg-wire px-5 py-2.5 font-display text-sm font-semibold text-on-accent transition-colors hover:bg-wire-deep"
              >
                Seekhna shuru karo →
              </Link>
              <a
                href="#route-map"
                className="rounded-lg border border-line-strong bg-surface px-5 py-2.5 font-display text-sm font-semibold text-ink transition-colors hover:border-wire hover:text-wire"
              >
                Poora curriculum dekho
              </a>
              <Link
                href="/simulators"
                className="rounded-lg border border-dashed border-signal bg-signal-tint px-5 py-2.5 font-display text-sm font-semibold text-signal transition-colors hover:bg-signal hover:text-on-accent"
              >
                Simulator lab →
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-4 gap-4 border-t border-line pt-6">
              {heroStats.map((s) => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="font-display text-2xl font-bold tabular-nums text-ink">
                    {s.value}
                  </dd>
                  <dd className="eyebrow mt-0.5 text-[9.5px] text-muted">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          <ScalingHero />
        </div>
      </section>

      {/* ── Curriculum route map ────────────────────────────── */}
      <section id="route-map" className="mx-auto max-w-6xl px-5 py-14">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-signal">curriculum · beginner → advanced</p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Chalo, route pakadte hain
            </h2>
            <p className="mt-2 max-w-2xl text-[0.97rem] leading-relaxed text-muted">
              {stats.modules} modules, {stats.chapters} chapters — ek line par bichi hui. Har node
              ek chapter hai; poori ho gayi to node bhar jayega.{' '}
              <span className="text-signal">Pehla undone node</span> tumhara next stop hai.
            </p>
          </div>
        </div>

        <RouteMap modules={curriculum.modules} chapters={curriculum.chapters} />
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted">
          <p>
            Notes:{' '}
            <a
              href={curriculum.source}
              target="_blank"
              rel="noreferrer"
              className="text-wire underline underline-offset-2"
            >
              liquidslr/system-design-notes
            </a>{' '}
            (System Design Interview — Alex Xu)
          </p>
        </div>
      </footer>
    </>
  )
}
