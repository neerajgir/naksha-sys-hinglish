'use client'

import { useMemo, useState } from 'react'
import { FAIL, FAIL_TINT, MUTED, PASS, PASS_TINT, SIGNAL, SIGNAL_TINT, SimShell, SliderRow, Stat, SURFACE, ToggleRow, WIRE, LINE } from './ui'

const BASE_PER_SERVER = 500 // req/s ek server
const CACHE_HIT_EFFECT = 0.85 // cache on = DB load 85% kam
const REPLICA_EFFECT = 0.5 // har replica read load aadha

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`
  return String(Math.round(n))
}
function fmtMs(ms: number) {
  if (ms >= 1000) return `${(ms / 1000).toFixed(1)} s`
  return `${Math.round(ms)} ms`
}

export default function ScalingSim() {
  const [usersK, setUsersK] = useState(10) // hazar mein
  const [servers, setServers] = useState(1)
  const [cacheOn, setCacheOn] = useState(false)
  const [replicas, setReplicas] = useState(0)
  const [dbCapacity, setDbCapacity] = useState(600)

  const calc = useMemo(() => {
    const tps = usersK * 50 // har 1000 users ≈ 50 req/s
    const effectiveTps = cacheOn ? tps * (1 - CACHE_HIT_EFFECT * 0.9) : tps
    const appUtil = Math.min(100, (effectiveTps / (servers * BASE_PER_SERVER)) * 100)
    const dbLoad = cacheOn ? effectiveTps * 0.15 : effectiveTps
    const dbTotalCap = dbCapacity * (1 + replicas * REPLICA_EFFECT)
    const dbUtil = Math.min(100, (dbLoad / Math.max(dbTotalCap, 1)) * 100)

    // queueing: latency 1/(1-util) style hockey stick
    const queueMs = (util: number) => {
      if (util >= 100) return 4000
      if (util < 50) return 12
      return Math.round(12 + (util - 50) * (util - 50) * 0.55)
    }
    const p50 = 80 + queueMs(appUtil) + queueMs(dbUtil) * 0.6 + (cacheOn ? -30 : 0)
    const p99 = p50 * (appUtil > 85 || dbUtil > 85 ? 6 : appUtil > 70 || dbUtil > 70 ? 3.5 : 1.8)
    const inFlight = Math.round((tps * p50) / 1000)
    const overloaded = appUtil >= 100 || dbUtil >= 100
    return { tps, effectiveTps, appUtil, dbUtil, dbLoad, dbTotalCap, p50, p99, inFlight, overloaded }
  }, [usersK, servers, cacheOn, replicas, dbCapacity])

  const svgW = 640
  const svgH = 300
  const chart = useMemo(() => {
    const pts: string[] = []
    const N = 60
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * 100
      const appU = Math.min(100, u)
      const q = appU >= 100 ? 4000 : appU < 50 ? 12 : 12 + (appU - 50) * (appU - 50) * 0.55
      const ms = 80 + q
      const x = 60 + (i / N) * (svgW - 90)
      const y = svgH - 36 - Math.min(1, ms / 2200) * (svgH - 80)
      pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`)
    }
    return pts.join(' ')
  }, [])

  const markerU = Math.min(calc.appUtil, 100)
  const markerX = 60 + (markerU / 100) * (svgW - 90)
  const markerY = svgH - 36 - Math.min(1, calc.p50 / 2200) * (svgH - 80)

  return (
    <SimShell
      eyebrow="simulator · scaling playground"
      title="Users badhao — hockey stick khud banao"
      right={
        <span
          className="rounded-full px-2.5 py-1 font-mono text-[11px] font-bold"
          style={{
            background: calc.overloaded ? FAIL_TINT : calc.appUtil > 80 || calc.dbUtil > 80 ? SIGNAL_TINT : PASS_TINT,
            color: calc.overloaded ? FAIL : calc.appUtil > 80 || calc.dbUtil > 80 ? SIGNAL : PASS,
          }}
        >
          {calc.overloaded ? '⚠ overloaded' : calc.appUtil > 80 || calc.dbUtil > 80 ? 'headroom kam hai' : '✓ healthy'}
        </span>
      }
      footer={
        <p className="border-t border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-ink-soft sm:px-5">
          <span className="font-semibold text-ink">Seekh:</span> 70% busy par rukna sahi hai — 96% par queue phat ti hai.
          Cache DB ko bachata hai, replicas read ko. Lekin physics nahi badalti: door ka user hamesha slow rahega
          (CDN/region uska ilaaj hai).
        </p>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" role="img" aria-label="Latency vs utilization hockey stick chart">
            {[0, 500, 1000, 1500, 2000].map((ms) => {
              const y = svgH - 36 - (ms / 2200) * (svgH - 80)
              return (
                <g key={ms}>
                  <line x1={52} x2={svgW - 22} y1={y} y2={y} stroke={LINE} strokeWidth="1" strokeDasharray="3 4" />
                  <text x={48} y={y + 4} textAnchor="end" fontSize="10" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
                    {ms >= 1000 ? `${ms / 1000}s` : `${ms}`}
                  </text>
                </g>
              )
            })}
            <path d={chart} fill="none" stroke={FAIL} strokeWidth="2.5" />
            <rect x={60 + 0.7 * (svgW - 90)} y={16} width={0.3 * (svgW - 90)} height={svgH - 52} fill={FAIL} opacity="0.06" />
            <text x={60 + 0.7 * (svgW - 90)} y={28} fontSize="10" fill={FAIL} style={{ fontFamily: 'var(--font-mono)' }}>
              danger zone &gt;70%
            </text>
            <circle cx={markerX} cy={markerY} r="8" fill={WIRE} stroke={SURFACE} strokeWidth="2.5" />
            <text x={markerX} y={markerY - 14} textAnchor="middle" fontSize="12" fontWeight="700" fill={WIRE} style={{ fontFamily: 'var(--font-mono)' }}>
              tum yahan · {fmtMs(calc.p50)}
            </text>
            <text x={svgW / 2} y={svgH - 8} textAnchor="middle" fontSize="11" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }}>
              utilization →
            </text>
            <text x={16} y={svgH / 2} textAnchor="middle" fontSize="11" fill={MUTED} style={{ fontFamily: 'var(--font-mono)' }} transform={`rotate(-90 16 ${svgH / 2})`}>
              p50 latency
            </text>
          </svg>

          <div className="mt-2 space-y-2">
            <div>
              <div className="mb-1 flex justify-between font-mono text-[11px] text-muted">
                <span>app servers busy</span>
                <span className="tabular-nums">{Math.round(calc.appUtil)}% · {fmt(calc.effectiveTps)}/{fmt(servers * BASE_PER_SERVER)} req/s</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, calc.appUtil)}%`, background: calc.appUtil > 85 ? FAIL : calc.appUtil > 70 ? SIGNAL : WIRE }} />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between font-mono text-[11px] text-muted">
                <span>database busy</span>
                <span className="tabular-nums">{Math.round(calc.dbUtil)}% · {fmt(calc.dbLoad)}/{fmt(calc.dbTotalCap)} req/s</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(100, calc.dbUtil)}%`, background: calc.dbUtil > 85 ? FAIL : calc.dbUtil > 70 ? SIGNAL : PASS }} />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-3.5">
          <SliderRow id="sc-users" label="Users" value={usersK} min={1} max={200} step={1} hint="hazar mein — 200 = 2 lakh users" onChange={setUsersK} format={(v) => `${v}k`} />
          <SliderRow id="sc-servers" label="App servers" value={servers} min={1} max={10} hint="har ek ~500 req/s" onChange={setServers} />
          <ToggleRow id="sc-cache" label="Cache layer" checked={cacheOn} hint="DB load ~85% kam" onChange={setCacheOn} />
          <SliderRow id="sc-replicas" label="DB replicas" value={replicas} min={0} max={4} hint="reads baant te hain" onChange={setReplicas} />
          <SliderRow id="sc-db" label="DB capacity" value={dbCapacity} min={200} max={2000} step={100} unit=" req/s" onChange={setDbCapacity} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Traffic" value={`${fmt(calc.tps)} req/s`} sub={`${usersK}k users ≈`} tone="wire" />
        <Stat label="p50 latency" value={fmtMs(calc.p50)} sub="aadhe requests isse tez" tone={calc.p50 > 1000 ? 'fail' : calc.p50 > 400 ? 'signal' : 'pass'} />
        <Stat label="p99 latency" value={fmtMs(calc.p99)} sub="1% isse slow — wahi feel hota hai" tone={calc.p99 > 3000 ? 'fail' : 'ink'} />
        <Stat label="In flight" value={String(calc.inFlight)} sub="Little's Law: tps × latency" />
      </div>
    </SimShell>
  )
}
