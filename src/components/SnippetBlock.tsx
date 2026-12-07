'use client'

import { useEffect, useRef, useState } from 'react'

type SnippetProps = {
  title: string
  note: string
  html: string
  raw: string
  lang?: string
}

export default function SnippetBlock({ title, note, html, raw, lang = 'js' }: SnippetProps) {
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(copyTimer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(raw)
      setCopied(true)
      window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <figure className="overflow-hidden rounded-xl border border-line bg-surface">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <span className="eyebrow mr-2 rounded bg-wire-tint px-1.5 py-0.5 text-wire-deep">
            {lang}
          </span>
          <span className="font-display text-sm font-bold text-ink">{title}</span>
          <p className="text-[13px] leading-snug text-muted">{note}</p>
        </div>
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-md border border-line-strong px-2.5 py-1 font-mono text-[11px] text-ink-soft transition-colors hover:border-wire hover:text-wire"
        >
          {copied ? 'copied ✓' : 'copy'}
        </button>
      </figcaption>
      <pre className="overflow-x-auto bg-night p-4 font-mono text-[13px] leading-relaxed">
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </figure>
  )
}
