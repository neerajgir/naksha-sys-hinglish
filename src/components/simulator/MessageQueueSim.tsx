'use client'

import { useEffect, useRef, useState } from 'react'
import { FAIL, INK, MUTED, PASS, SIGNAL, SIGNAL_TINT, SimShell, SliderRow, Stat, SURFACE, WIRE, WIRE_TINT, LINE_STRONG } from './ui'

type Job = { id: number; t0: number; state: 'queued' | 'running' | 'done'; worker: number | null; doneAt: number; waitMs: number }

const SERVICE_MS = 1400
const MAX_VISIBLE = 24

export default function MessageQueueSim() {
  const [playing, setPlaying] = useState(true)
  const [producerRate, setProducerRate] = useState(3)
  const [workers, setWorkers] = useState(2)
  const [burst, setBurst] = useState(8)
  const [jobs, setJobs] = useState<Job[]>([])
  const [tick, setTick] = useState(0)
  const [doneCount, setDoneCount] = useState(0)
  const [maxBacklog, setMaxBacklog] = useState(0)
  const idRef = useRef(1)
  const startRef = useRef<number | null>(null)
  const lastRef = useRef(0)
  const busyRef = useRef<boolean[]>([])

  useEffect(() => {
    busyRef.current = Array.from({ length: workers }, (_, i) => busyRef.current[i] ?? false)
  }, [workers])

  useEffect(() => {
    if (!playing) return
    let raf = 0
    const loop = (t: number) => {
      if (startRef.current === null) startRef.current = t
      const now = t - startRef.current
      setTick(now)

      setJobs((prev) => {
        let next = prev.map((j) => {
          if (j.state === 'running' && now >= j.doneAt) {
            if (j.worker !== null) busyRef.current[j.worker] = false
            return { ...j, state: 'done' as const }
          }
          return j
        })
        const finished = next.filter((j) => j.state === 'done' && now - j.doneAt > 900)
        if (finished.length) next = next.filter((j) => !(j.state === 'done' && now - j.doneAt > 900))

        // assignment
        next = next.map((j) => {
          if (j.state !== 'queued') return j
          const w = busyRef.current.findIndex((b) => !b)
          if (w === -1) return j
          busyRef.current[w] = true
          return { ...j, state: 'running' as const, worker: w, doneAt: now + SERVICE_MS, waitMs: now - j.t0 }
        })

        return next.slice(-MAX_VISIBLE - workers * 2)
      })

      // production
      const interval = 1000 / Math.max(producerRate, 0.1)
      if (now - lastRef.current >= interval) {
        lastRef.current = now
        const id = idRef.current++
        setJobs((p) => [...p, { id, t0: now, state: 'queued', worker: null, doneAt: 0, waitMs: 0 }])
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, producerRate, workers])

  // max backlog / done are derived in render below — no effect sync needed

  const sendBurst = () => {
    const now = performance.now() - (startRef.current ?? performance.now())
    setJobs((p) => [
      ...p,
      ...Array.from({ length: burst }, () => ({
        id: idRef.current++,
        t0: now + Math.random() * 200,
        state: 'queued' as const,
        worker: null,
        doneAt: 0,
        waitMs: 0,
      })),
    ])
  }

  const reset = () => {
    setJobs([])
    setDoneCount(0)
    setMaxBacklog(0)
    idRef.current = 1
    startRef.current = null
    lastRef.current = 0
    busyRef.current = busyRef.current.map(() => false)
  }

  const queued = jobs.filter((j) => j.state === 'queued')
  const running = jobs.filter((j) => j.state === 'running')
  const done = jobs.filter((j) => j.state === 'done')
  const liveMaxBacklog = Math.max(maxBacklog, queued.length)
  const liveDoneCount = Math.max(doneCount, done.length)
  const avgWait = done.length ? Math.round(done.reduce((s, j) => s + j.waitMs, 0) / done.length) : 0
  const capacityPerWorker = 1000 / SERVICE_MS
  const totalCapacity = (workers * capacityPerWorker)
  const overloaded = producerRate > totalCapacity

  const W = 640
  const H = 280
  const queueX = 120
  const workerX = 460

  return (
    <SimShell
      eyebrow="simulator · message queue"
      title="Burst aaya — queue ne sambhala, workers ne saaf kiya"
      right={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={sendBurst}
            className="shrink-0 rounded-lg bg-signal px-3.5 py-2 font-display text-sm font-semibold text-on-accent transition-colors hover:brightness-95"
          >
            ⚡ Burst bhejo
          </button>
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
        </div>
      }
      footer={
        <p className="border-t border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-soft sm:px-5">
          <span className="font-semibold text-ink">Seekh:</span> producer fast, consumer slow chalega — queue beech
          mein buffer hai. Lekin agar rate capacity se zyada rahi to backlog badhta rahega — yahi backpressure hai.
        </p>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Message queue diagram">
        {/* producer */}
        <rect x={18} y={H / 2 - 30} width={96} height={60} rx="12" fill={WIRE_TINT} stroke={WIRE} strokeWidth="1.5" />
        <text x={66} y={H / 2 - 2} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
          producer
        </text>
        <text x={66} y={H / 2 + 14} textAnchor="middle" fontSize="10" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
          {producerRate}/s
        </text>

        {/* queue track */}
        <path d={`M114 ${H / 2} H${queueX + 130}`} stroke={LINE_STRONG} strokeWidth="2" strokeDasharray="5 5" fill="none" />
        <text x={queueX + 65} y={H / 2 + 52} textAnchor="middle" fontSize="11" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
          queue · {queued.length} waiting
        </text>

        {/* workers */}
        {Array.from({ length: workers }, (_, wi) => {
          const y = 36 + wi * ((H - 72) / Math.max(workers - 1, 1))
          const busy = running.some((j) => j.worker === wi)
          return (
            <g key={wi}>
              <path d={`M${queueX + 130} ${H / 2} C ${queueX + 210} ${H / 2}, ${workerX - 170} ${y}, ${workerX - 62} ${y}`} stroke={WIRE} strokeWidth="1.2" strokeDasharray="5 5" fill="none" opacity="0.7" />
              <rect x={workerX - 62} y={y - 24} width={124} height={48} rx="10" fill={busy ? SIGNAL_TINT : SURFACE} stroke={busy ? SIGNAL : INK} strokeWidth="1.5" />
              <text x={workerX} y={y - 2} textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} style={{ fontFamily: 'var(--font-mono)' }}>
                consumer {wi + 1}
              </text>
              <text x={workerX} y={y + 14} textAnchor="middle" fontSize="10" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
                {busy ? 'kaam kar raha…' : 'idle'}
              </text>
            </g>
          )
        })}

        {/* jobs in queue */}
        {queued.slice(0, MAX_VISIBLE).map((j, i) => (
          <rect key={j.id} x={queueX + 6 + i * 11} y={H / 2 - 9} width={14} height={18} rx="3" fill={SURFACE} stroke={SIGNAL} strokeWidth="1.5" />
        ))}
        {/* running jobs animation */}
        {running.map((j) => {
          const prog = Math.min(1, (tick - (j.doneAt - SERVICE_MS)) / SERVICE_MS)
          const wi = j.worker ?? 0
          const wy = 36 + wi * ((H - 72) / Math.max(workers - 1, 1))
          const x = queueX + 130 + (workerX - 62 - (queueX + 130)) * prog
          const y = H / 2 + (wy - H / 2) * prog * prog * (3 - 2 * prog)
          return <circle key={j.id} cx={x} cy={y} r="6" fill={WIRE} />
        })}
        {/* done check */}
        {done.slice(-3).map((j, i) => (
          <text key={j.id} x={workerX + 78} y={H / 2 - 30 + i * 22} fontSize="13" fill={PASS} style={{ fontFamily: 'var(--font-mono)' }}>
            ✓
          </text>
        ))}
      </svg>

      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`Backlog ${queued.length}`}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, (queued.length / Math.max(liveMaxBacklog, 10)) * 100)}%`, background: overloaded ? FAIL : SIGNAL }}
        />
      </div>
      <p className="mt-1 font-mono text-[11px] text-muted">
        backlog {queued.length} · max dekha {liveMaxBacklog} · capacity ~{totalCapacity.toFixed(1)}/s vs producer {producerRate}/s
        {overloaded && <span className="font-semibold text-fail"> — producer capacity se tez hai, queue badhegi!</span>}
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <SliderRow id="mq-rate" label="Producer rate" value={producerRate} min={1} max={8} unit=" /s" hint="kitni jobs/s queue mein daal raha hai" onChange={setProducerRate} />
        <SliderRow id="mq-workers" label="Consumers" value={workers} min={1} max={4} hint="har consumer ~0.7 jobs/s" onChange={setWorkers} />
        <SliderRow id="mq-burst" label="Burst size" value={burst} min={2} max={20} unit=" jobs" onChange={setBurst} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Waiting" value={String(queued.length)} tone={queued.length > 10 ? 'fail' : queued.length > 3 ? 'signal' : 'ink'} sub="queue mein khade" />
        <Stat label="Running" value={String(running.length)} sub="consumers par" tone="wire" />
        <Stat label="Done" value={String(liveDoneCount)} sub="complete ho gaye" tone="pass" />
        <Stat label="Avg wait" value={`${(avgWait / 1000).toFixed(1)} s`} sub={avgWait > 3000 ? 'backlog zyada hai' : 'queue se pickup tak'} tone={avgWait > 3000 ? 'fail' : 'ink'} />
      </div>

      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-lg border border-line-strong px-3.5 py-2 text-sm text-ink-soft transition-colors hover:border-wire hover:text-wire"
      >
        ↺ Reset simulation
      </button>
    </SimShell>
  )
}
