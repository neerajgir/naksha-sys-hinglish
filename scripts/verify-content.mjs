import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor

function makeAssert() {
  const assert = (cond, msg = 'assertion fail ho gayi') => {
    if (!cond) throw new Error(msg)
  }
  assert.equal = (actual, expected, msg) => {
    if (actual !== expected) throw new Error(`${msg ?? 'assertion fail'} (${String(actual)} !== ${String(expected)})`)
  }
  return assert
}

async function runTests(code, tests) {
  const results = []
  for (let i = 0; i < tests.length; i++) {
    const t = tests[i]
    try {
      new AsyncFunction('assert', `"use strict";\n${code}`)
    } catch (e) {
      results.push({ i, ok: false, msg: `syntax: ${e.message}` })
      continue
    }
    try {
      const fn = new AsyncFunction('assert', `"use strict";\n${code}\n;\n${t}`)
      await fn(makeAssert())
      results.push({ i, ok: true })
    } catch (e) {
      results.push({ i, ok: false, msg: `${e.message} :: ${t.split('\n')[0].slice(0, 70)}` })
    }
  }
  return results
}

const only = process.argv.slice(2)
const CHAPTERS = 'content/chapters'
const slugs = readdirSync(CHAPTERS)
  .filter((d) => existsSync(join(CHAPTERS, d, 'practice.json')))
  .filter((d) => only.length === 0 || only.includes(d))

let problems = 0
let challengeCount = 0

for (const slug of slugs) {
  const practice = JSON.parse(readFileSync(join(CHAPTERS, slug, 'practice.json'), 'utf8'))
  for (const ch of practice.challenges ?? []) {
    challengeCount++
    const sol = await runTests(ch.solution, ch.tests)
    const starter = await runTests(ch.starterCode ?? '', ch.tests)
    const solFails = sol.filter((r) => !r.ok)
    const starterPasses = starter.filter((r) => r.ok)
    if (solFails.length) {
      problems++
      console.log(`\n✗ ${slug} / ${ch.id} — solution fails ${solFails.length}/${sol.length} tests`)
      for (const f of solFails) console.log(`   test ${f.i + 1}: ${f.msg}`)
    }
    if (starter.length && starterPasses.length === starter.length) {
      console.log(`⚠ ${slug} / ${ch.id} — starter already passes all tests`)
    }
  }
}

console.log(`\n${slugs.length} chapters · ${challengeCount} challenges checked · ${problems} broken`)
process.exit(problems ? 1 : 0)
