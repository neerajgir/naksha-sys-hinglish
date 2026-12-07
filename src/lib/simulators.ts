export type SimId =
  | 'request-lifecycle'
  | 'load-balancing'
  | 'caching'
  | 'consistent-hashing'
  | 'message-queue'
  | 'rate-limiter'
  | 'scaling'

export type SimMeta = {
  id: SimId
  title: string
  eyebrow: string
  summary: string
  chapterSlugs: string[]
  accent: string
}

export const SIMULATORS: SimMeta[] = [
  {
    id: 'request-lifecycle',
    title: 'Request ka safar',
    eyebrow: 'browser → server → database',
    summary: 'Ek page load mein time kahan jaata hai — DNS, handshake, query, download. Sliders ghumao, total badalta dekho.',
    chapterSlugs: ['scaling'],
    accent: 'var(--color-wire)',
  },
  {
    id: 'load-balancing',
    title: 'Load Balancer',
    eyebrow: 'traffic police',
    summary: 'Round-robin, least-connections aur weighted — teen policies ek hi traffic par chalao. Ek server down karke dekho, LB khud sambhalta hai.',
    chapterSlugs: ['scaling'],
    accent: 'var(--color-wire)',
  },
  {
    id: 'caching',
    title: 'Cache Hit / Miss',
    eyebrow: 'gullak wali trick',
    summary: 'Cache on/off, TTL aur hot keys — DB par kitna bojh girta hai aur latency kitni badalti hai, live dekho.',
    chapterSlugs: ['scaling', 'key-value-store'],
    accent: 'var(--color-signal)',
  },
  {
    id: 'consistent-hashing',
    title: 'Consistent Hashing',
    eyebrow: 'ring par keys',
    summary: 'Keys ring par baithti hain. Ek node hatao — kitni keys hilti hain, modulo hashing se compare karo.',
    chapterSlugs: ['consistent-hashing'],
    accent: 'var(--color-pass)',
  },
  {
    id: 'message-queue',
    title: 'Message Queue',
    eyebrow: 'producer → consumer',
    summary: 'Burst traffic queue mein khadi hoti hai. Consumers badhao ya kam karo — backlog aur wait time dekho.',
    chapterSlugs: ['distributed-message-queue', 'notification-system'],
    accent: 'var(--color-signal)',
  },
  {
    id: 'rate-limiter',
    title: 'Rate Limiter',
    eyebrow: 'bouncer gate par',
    summary: 'Token bucket live: tokens bharte hain, requests khaati hain. Burst bhej ke dekho — kaun rukta hai, kaun jaata hai.',
    chapterSlugs: ['rate-limiter'],
    accent: 'var(--color-fail)',
  },
  {
    id: 'scaling',
    title: 'Scaling Playground',
    eyebrow: 'zero se millions',
    summary: 'Users badhao, servers badhao, cache aur replica lagao — utilization, queue aur p99 latency ka hockey-stick khud banao.',
    chapterSlugs: ['scaling', 'back-of-the-envelope-estimation'],
    accent: 'var(--color-wire)',
  },
]

export function getSimulator(id: string): SimMeta | null {
  return SIMULATORS.find((s) => s.id === id) ?? null
}

/** Simulators attached to a chapter (first carousel entry comes from this list). */
export function getSimulatorsForChapter(slug: string): SimMeta[] {
  return SIMULATORS.filter((s) => s.chapterSlugs.includes(slug))
}
