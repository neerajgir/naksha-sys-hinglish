import fs from 'node:fs'
import path from 'node:path'

export type ChapterMeta = {
  number: number
  slug: string
  title: string
  module: string | null
}

export type Module = {
  id: string
  title: string
  level: 'Beginner' | 'Intermediate' | 'Advanced'
  blurb: string
  chapters: string[]
}

export type Curriculum = {
  source: string
  modules: Module[]
  chapters: ChapterMeta[]
}

export type Snippet = { id: string; title: string; note: string; code: string }
export type QuizItem = { q: string; options: string[]; answer: number; why: string }
export type WrittenItem = { q: string; answer: string }
export type Task = { id: string; text: string; hint?: string }
export type Challenge = {
  id: string
  title: string
  brief: string
  starterCode: string
  tests: string[]
  solution: string
}
export type Practice = {
  quiz: QuizItem[]
  questions: WrittenItem[]
  tasks: Task[]
  challenges: Challenge[]
}
export type CodeFile = { snippets: Snippet[] }

export type Chapter = {
  meta: ChapterMeta
  module: Module | null
  lessonMd: string
  hinglishMd: string | null
  code: CodeFile | null
  practice: Practice | null
}

const ROOT = process.cwd()
const CHAPTERS_DIR = path.join(ROOT, 'content', 'chapters')

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T
  } catch {
    return fallback
  }
}

function readText(file: string): string | null {
  try {
    return fs.readFileSync(file, 'utf8')
  } catch {
    return null
  }
}

let curriculumCache: Curriculum | null = null

export function getCurriculum(): Curriculum {
  if (!curriculumCache) {
    curriculumCache = readJson<Curriculum>(path.join(ROOT, 'content', 'curriculum.json'), {
      source: '',
      modules: [],
      chapters: [],
    })
  }
  return curriculumCache
}

export function getChapterMetas(): ChapterMeta[] {
  return getCurriculum().chapters
}

export function getChapter(slug: string): Chapter | null {
  const curriculum = getCurriculum()
  const meta = curriculum.chapters.find((c) => c.slug === slug)
  if (!meta) return null

  const dir = path.join(CHAPTERS_DIR, slug)
  const lessonMd = readText(path.join(dir, 'lesson.md'))
  if (!lessonMd) return null

  return {
    meta,
    module: curriculum.modules.find((m) => m.id === meta.module) ?? null,
    lessonMd,
    hinglishMd: readText(path.join(dir, 'hinglish.md')),
    code: fs.existsSync(path.join(dir, 'code.json'))
      ? readJson<CodeFile | null>(path.join(dir, 'code.json'), null)
      : null,
    practice: fs.existsSync(path.join(dir, 'practice.json'))
      ? readJson<Practice | null>(path.join(dir, 'practice.json'), null)
      : null,
  }
}

/** Prev/next along the route (flat curriculum order). */
export function getNeighbors(slug: string): { prev: ChapterMeta | null; next: ChapterMeta | null } {
  const chapters = getChapterMetas()
  const i = chapters.findIndex((c) => c.slug === slug)
  if (i === -1) return { prev: null, next: null }
  return { prev: chapters[i - 1] ?? null, next: chapters[i + 1] ?? null }
}

/** Hinglish blurb shown on cards — injected into curriculum.json at content time. */
export function getBlurb(slug: string): string | null {
  const blurb = readJson<Record<string, string>>(path.join(ROOT, 'content', 'blurbs.json'), {})
  return blurb[slug] ?? null
}

export type Stats = {
  chapters: number
  modules: number
  images: number
  quiz: number
  tasks: number
  challenges: number
  snippets: number
}

let statsCache: Stats | null = null

/** Real numbers for the hero — counted from the actual content tree. */
export function getStats(): Stats {
  if (statsCache) return statsCache

  const curriculum = getCurriculum()
  const stats: Stats = {
    chapters: curriculum.chapters.length,
    modules: curriculum.modules.length,
    images: 0,
    quiz: 0,
    tasks: 0,
    challenges: 0,
    snippets: 0,
  }

  const walk = (dir: string) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(dir, e.name))
      else stats.images += 1
    }
  }
  const imagesRoot = path.join(ROOT, 'public', 'ch')
  if (fs.existsSync(imagesRoot)) walk(imagesRoot)

  for (const c of curriculum.chapters) {
    const code = readJson<CodeFile | null>(path.join(CHAPTERS_DIR, c.slug, 'code.json'), null)
    const practice = readJson<Practice | null>(path.join(CHAPTERS_DIR, c.slug, 'practice.json'), null)
    stats.snippets += code?.snippets?.length ?? 0
    stats.quiz += practice?.quiz?.length ?? 0
    stats.tasks += practice?.tasks?.length ?? 0
    stats.challenges += practice?.challenges?.length ?? 0
  }

  statsCache = stats
  return stats
}
