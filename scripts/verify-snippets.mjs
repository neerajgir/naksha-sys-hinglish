/**
 * Syntax-checks every snippet in every chapter's code.json.
 * Usage: node scripts/verify-snippets.mjs [slug ...]
 */
import fs from 'node:fs'
import path from 'node:path'

const CHAPTERS = path.join(process.cwd(), 'content', 'chapters')
const only = process.argv.slice(2)
const slugs = fs
  .readdirSync(CHAPTERS)
  .filter((d) => fs.existsSync(path.join(CHAPTERS, d, 'code.json')))
  .filter((d) => only.length === 0 || only.includes(d))

let bad = 0
let total = 0
for (const slug of slugs) {
  const { snippets = [] } = JSON.parse(fs.readFileSync(path.join(CHAPTERS, slug, 'code.json'), 'utf8'))
  for (const s of snippets) {
    total++
    try {
      // Compile as an async function body so top-level `await` also works.
      new Function(`return (async () => {\n${s.code}\n})`)
      if (s.code.includes('\u0645') || /[\u0600-\u06FF]/.test(s.code)) {
        console.log(`⚠ ${slug}/${s.id} — non-Latin script in code`)
      }
    } catch (e) {
      bad++
      console.log(`✗ ${slug}/${s.id} — ${e.message}`)
    }
  }
}
console.log(`\n${slugs.length} chapters · ${total} snippets · ${bad} broken`)
process.exit(bad ? 1 : 0)
