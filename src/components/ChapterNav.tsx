'use client'

import { useEffect, useMemo, useState } from 'react'

export type NavHeading = { id: string; text: string; depth: number }
export type NavSection = { id: string; label: string; headings: NavHeading[] }

/** Tracks which section (and heading) is at the top of the viewport. */
function useActiveAnchor(ids: string[]) {
  const [active, setActive] = useState<string>(ids[0] ?? '')

  useEffect(() => {
    let frame = 0
    const onScroll = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        const offset = 130
        let current = ids[0] ?? ''
        for (const id of ids) {
          const el = document.getElementById(id)
          if (el && el.getBoundingClientRect().top - offset <= 0) current = id
        }
        // bottom of page → last id wins
        if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
          current = ids[ids.length - 1] ?? current
        }
        setActive(current)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [ids])

  return active
}

/** Sticky chip bar under the header — always visible. */
export function SectionNavBar({ sections }: { sections: NavSection[] }) {
  const flat = useMemo(() => sections.flatMap((s) => [s.id, ...s.headings.map((h) => h.id)]), [sections])
  const active = useActiveAnchor(flat)
  const activeSection = sections.find((s) => s.id === active) ?? sections[0]

  return (
    <nav
      aria-label="Chapter sections"
      className="sticky top-14 z-30 border-b border-line bg-paper/92 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-5 py-2.5">
        {sections.map((s) => {
          const on = s.id === activeSection?.id
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
                on
                  ? 'bg-wire text-on-accent'
                  : 'border border-line-strong bg-surface text-ink-soft hover:border-wire hover:text-wire'
              }`}
            >
              {s.label}
            </a>
          )
        })}
      </div>
    </nav>
  )
}

/** Desktop right rail — sections + their in-section headings. */
export function SectionRail({ sections }: { sections: NavSection[] }) {
  const flat = useMemo(() => sections.flatMap((s) => [s.id, ...s.headings.map((h) => h.id)]), [sections])
  const active = useActiveAnchor(flat)
  const activeSection = sections.find((s) => s.id === active) ?? sections[0]

  return (
    <nav
      aria-label="Chapter outline"
      className="sticky top-32 max-h-[calc(100vh-9.5rem)] overflow-y-auto pb-8"
    >
      <p className="eyebrow mb-3 text-muted">is page par</p>
      <ul className="space-y-1">
        {sections.map((s) => {
          const on = s.id === activeSection?.id
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className={`block rounded-md px-2 py-1 text-[13px] font-medium transition-colors ${
                  on ? 'bg-wire-tint text-wire-deep' : 'text-ink-soft hover:text-wire'
                }`}
              >
                {s.label}
              </a>
              {on && s.headings.length > 0 && (
                <ul className="mb-1 mt-1 space-y-0.5 border-l border-line pl-3">
                  {s.headings.map((h) => {
                    const subOn = h.id === active
                    return (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          className={`block truncate rounded px-2 py-0.5 text-[12px] transition-colors ${
                            subOn ? 'text-signal' : 'text-muted hover:text-ink'
                          }`}
                          title={h.text}
                        >
                          {h.text}
                        </a>
                      </li>
                    )
                  })}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
