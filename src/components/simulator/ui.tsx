'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

export const WIRE = 'var(--color-wire)'
export const SIGNAL = 'var(--color-signal)'
export const PASS = 'var(--color-pass)'
export const FAIL = 'var(--color-fail)'
export const INK = 'var(--color-ink)'
export const MUTED = 'var(--color-muted)'
export const LINE = 'var(--color-line)'
export const LINE_STRONG = 'var(--color-line-strong)'
export const WIRE_TINT = 'var(--color-wire-tint)'
export const SIGNAL_TINT = 'var(--color-signal-tint)'
export const PASS_TINT = 'var(--color-pass-tint)'
export const FAIL_TINT = 'var(--color-fail-tint)'
export const SURFACE = 'var(--color-surface)'

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return reduced
}

/** Runs `fn` every `intervalMs` unless paused/reduced-motion. Returns a "now" tick. */
export function useTick(intervalMs: number, active = true) {
  const [, setNow] = useState(0)
  const reduced = usePrefersReducedMotion()
  useEffect(() => {
    if (!active || reduced) return
    const id = window.setInterval(() => setNow((n) => n + 1), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs, active, reduced])
  return reduced
}

export function SimShell({
  title,
  eyebrow,
  right,
  children,
  footer,
}: {
  title: string
  eyebrow: string
  right?: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-line px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="eyebrow text-signal">{eyebrow}</p>
          <h3 className="mt-0.5 font-display text-base font-bold tracking-tight text-ink">{title}</h3>
        </div>
        {right}
      </div>
      <div className="grid-paper px-3 py-4 sm:px-5">{children}</div>
      {footer}
    </div>
  )
}

export function PlayButton({
  playing,
  onToggle,
  label,
}: {
  playing: boolean
  onToggle: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={playing}
      className={`shrink-0 rounded-lg px-3.5 py-2 font-display text-sm font-semibold transition-colors ${
        playing
          ? 'border border-line-strong bg-surface text-ink hover:border-wire hover:text-wire'
          : 'bg-wire text-on-accent hover:bg-wire-deep'
      }`}
    >
      {playing ? '❚❚ Ruko' : `▶ ${label}`}
    </button>
  )
}

export function SliderRow({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  hint,
  onChange,
  format,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  step?: number
  unit?: string
  hint?: string
  onChange: (v: number) => void
  format?: (v: number) => string
}) {
  const shown = format ? format(value) : `${value}${unit}`
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-soft">
          {label}
        </label>
        <span className="font-mono text-[13px] font-semibold tabular-nums text-ink">{shown}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="sim-range mt-1.5 w-full"
      />
      {hint && <p className="mt-1 text-[11px] leading-snug text-muted">{hint}</p>}
    </div>
  )
}

export function ToggleRow({
  id,
  label,
  checked,
  hint,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  hint?: string
  onChange: (v: boolean) => void
}) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-start justify-between gap-3">
      <span className="min-w-0">
        <span className="block text-[13px] font-medium text-ink-soft">{label}</span>
        {hint && <span className="mt-0.5 block text-[11px] leading-snug text-muted">{hint}</span>}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-wire' : 'bg-line-strong'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-surface shadow transition-all ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </label>
  )
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">{label}</span>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
              value === o.value
                ? 'bg-ink text-surface'
                : 'border border-line-strong bg-surface text-ink-soft hover:border-wire hover:text-wire'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Stat({ label, value, tone = 'ink', sub }: { label: string; value: string; tone?: 'ink' | 'wire' | 'signal' | 'pass' | 'fail'; sub?: string }) {
  const color =
    tone === 'wire' ? 'text-wire' : tone === 'signal' ? 'text-signal' : tone === 'pass' ? 'text-pass' : tone === 'fail' ? 'text-fail' : 'text-ink'
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2.5">
      <p className="eyebrow text-[9px] text-muted">{label}</p>
      <p className={`mt-0.5 font-display text-lg font-bold leading-none tabular-nums ${color}`}>{value}</p>
      {sub && <p className="mt-1 text-[11px] leading-snug text-muted">{sub}</p>}
    </div>
  )
}

export function Bar({ value, max, color = WIRE, height = 8 }: { value: number; max: number; color?: string; height?: number }) {
  const pct = Math.min(100, Math.max(0, (value / (max || 1)) * 100))
  return (
    <div className="w-full overflow-hidden rounded-full bg-line" style={{ height }}>
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  )
}

/** Deterministic PRNG-ish jitter so renders stay stable between frames. */
export function jitter(seed: number, salt: number) {
  const x = Math.sin(seed * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

export function useCanvasSize(ref: React.RefObject<HTMLDivElement | null>) {
  const [size, setSize] = useState({ w: 640, h: 300 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      setSize({ w: Math.max(300, r.width), h: Math.max(220, Math.round(r.width * 0.47)) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

export function useStableRef<T>(value: T) {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  })
  return ref
}
