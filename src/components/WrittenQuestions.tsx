type WrittenItem = { q: string; answer: string }

/**
 * Interview-style open questions — server-rendered native <details>,
 * so they work with zero JS.
 */
export default function WrittenQuestions({ items }: { items: WrittenItem[] }) {
  return (
    <div className="space-y-3">
      {items.map((it, i) => (
        <details
          key={i}
          className="group rounded-xl border border-line bg-surface transition-colors open:border-wire/60"
        >
          <summary className="flex cursor-pointer list-none items-start gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
            <span className="mt-0.5 font-mono text-xs font-semibold text-signal">
              Q{String(i + 1).padStart(2, '0')}
            </span>
            <span className="flex-1 text-[0.96rem] font-medium leading-relaxed text-ink">
              {it.q}
            </span>
            <span
              aria-hidden="true"
              className="mt-0.5 font-mono text-sm text-muted transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <div className="border-t border-line/70 bg-wire-tint/40 px-5 py-4">
            <p className="eyebrow mb-2 text-[9.5px] text-wire">model answer</p>
            <p className="text-[0.94rem] leading-relaxed text-ink-soft">{it.answer}</p>
          </div>
        </details>
      ))}
    </div>
  )
}
