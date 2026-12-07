/**
 * Imports the system-design-notes GitHub repo into the site's content tree.
 *
 * Source:  <repo>/NN. Chapter Name/Readme.md  +  <repo>/NN. Chapter Name/images/
 * Output:  content/chapters/<slug>/lesson.md   (image paths rewritten to /ch/<slug>/images/...)
 *          public/ch/<slug>/images/*.png
 *          content/curriculum.json             (modules + chapter manifest)
 *
 * Re-run safe: overwrites generated files, leaves hand-written files
 * (hinglish.md, code.json, practice.json) untouched.
 */
import fs from 'node:fs'
import path from 'node:path'

const REPO = process.env.NOTES_REPO ?? 'C:/Users/DELL/AppData/Local/Temp/opencode/system-design-notes'
const ROOT = process.cwd()
const OUT = path.join(ROOT, 'content', 'chapters')
const PUBLIC = path.join(ROOT, 'public', 'ch')

/** Module track: order defines the learning path (beginner -> advanced). */
const MODULES = [
  {
    id: 'foundations',
    title: 'Foundations',
    level: 'Beginner',
    blurb: 'Zero se start — scaling, estimation aur interview framework. Yahi base aage sabka kaam aayega.',
    chapters: [1, 2, 3],
  },
  {
    id: 'building-blocks',
    title: 'Core Building Blocks',
    level: 'Beginner',
    blurb: 'Har bade system ka DNA — rate limiter, consistent hashing, KV store, IDs, URL shortener, crawler.',
    chapters: [4, 5, 6, 7, 8, 9],
  },
  {
    id: 'social-realtime',
    title: 'Social & Real-time',
    level: 'Intermediate',
    blurb: 'Feed, chat, notifications, video — teeno ka common thread: fan-out aur real-time delivery.',
    chapters: [10, 11, 12, 13, 14, 15],
  },
  {
    id: 'location-maps',
    title: 'Location & Maps',
    level: 'Intermediate',
    blurb: 'Geo data ka khel — quadtrees, geo-hashing aur radius queries jab crore users ek saath chalte hain.',
    chapters: [16, 17, 18],
  },
  {
    id: 'data-messaging',
    title: 'Distributed Data & Messaging',
    level: 'Intermediate',
    blurb: 'Queues, monitoring aur analytics pipelines — data jab scale par move hota hai to kya tootta hai.',
    chapters: [19, 20, 21],
  },
  {
    id: 'advanced-systems',
    title: 'Advanced Systems',
    level: 'Advanced',
    blurb: 'Paisa, inventory aur exchange — jahan consistency aur correctness paani nahi, jaan ka sawaal hai.',
    chapters: [22, 23, 24, 25, 26, 27, 28],
  },
]

const slugify = (name) =>
  name
    .replace(/^\d+\.\s*/, '')       // strip "01. " prefix
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) copyDir(s, d)
    else fs.copyFileSync(s, d)
  }
}

function rewriteImagePaths(markdown, slug) {
  return markdown
    .replace(/(src=["'])(\.\/)?\/?images\/+/g, `$1/ch/${slug}/images/`) // <img src="./images/x.png">
    .replace(/(\]\()\s*\.?\/?images\/+/g, `](/ch/${slug}/images/`)      // markdown ![alt](images/x.png)
}

// ---------------------------------------------------------------------------
const chapterDirs = fs
  .readdirSync(REPO, { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^\d+\./.test(e.name))
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))

const chapters = []
for (const dir of chapterDirs) {
  const srcDir = path.join(REPO, dir.name)
  const number = Number(dir.name.match(/^(\d+)\./)[1])
  const slug = slugify(dir.name)

  // Chapter markdown: Readme.md or README.md
  const mdName = fs.readdirSync(srcDir).find((f) => /^readme\.md$/i.test(f))
  if (!mdName) {
    console.warn(`! no readme in "${dir.name}", skipping`)
    continue
  }
  const raw = fs.readFileSync(path.join(srcDir, mdName), 'utf8')
  const titleMatch = raw.match(/^#\s+(?:Chapter\s+\d+:\s*)?(.+)$/m)
  const title = titleMatch ? titleMatch[1].trim() : dir.name.replace(/^\d+\.\s*/, '')

  const outDir = path.join(OUT, slug)
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(path.join(outDir, 'lesson.md'), rewriteImagePaths(raw, slug), 'utf8')

  // Images -> public (only if present)
  const imgSrc = path.join(srcDir, 'images')
  if (fs.existsSync(imgSrc)) {
    copyDir(imgSrc, path.join(PUBLIC, slug, 'images'))
  }

  chapters.push({ number, slug, title })
  console.log(`✓ ${String(number).padStart(2, '0')} ${slug} (${title})`)
}

// Curriculum manifest (module membership looked up per chapter)
const moduleOf = new Map()
for (const mod of MODULES) for (const n of mod.chapters) moduleOf.set(n, mod.id)

const curriculum = {
  source: 'https://github.com/liquidslr/system-design-notes',
  modules: MODULES.map(({ chapters: nums, ...mod }) => ({
    ...mod,
    chapters: nums.map((n) => chapters.find((c) => c.number === n)?.slug).filter(Boolean),
  })),
  chapters: chapters.map((c) => ({
    ...c,
    module: moduleOf.get(c.number) ?? null,
  })),
}

fs.mkdirSync(path.join(ROOT, 'content'), { recursive: true })
fs.writeFileSync(
  path.join(ROOT, 'content', 'curriculum.json'),
  JSON.stringify(curriculum, null, 2) + '\n',
  'utf8'
)

const missing = chapters.filter((c) => !moduleOf.has(c.number))
if (missing.length) console.warn('! chapters not in any module:', missing.map((c) => c.slug).join(', '))
console.log(`\n${chapters.length} chapters imported → content/chapters/, public/ch/`)
