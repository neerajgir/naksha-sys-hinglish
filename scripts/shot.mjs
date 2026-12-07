/**
 * Headless Chrome screenshot via CDP (no extra npm deps — Node 24 has WebSocket).
 *
 *   node scripts/shot.mjs <url> <out.png> [--full] [--scroll=SELECTOR] [--eval="js"] [--w=1400] [--h=1500] [--wait=800]
 *
 * --full        capture entire page height (capped at 16000px)
 * --scroll=X    scroll X into view (or to top offset if X starts with a number) before capture
 * --eval="js"   run JS in the page after load (e.g. click things), before capture
 */
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const args = process.argv.slice(2)
const url = args[0]
const out = args[1]
if (!url || !out) {
  console.error('usage: node scripts/shot.mjs <url> <out.png> [--full] [--scroll=sel] [--eval=js]')
  process.exit(1)
}

const flag = (name, def) => {
  const a = args.find((x) => x.startsWith(`--${name}=`))
  return a ? a.slice(name.length + 3) : def
}
const has = (name) => args.includes(`--${name}`)
const width = Number(flag('w', '1400'))
const height = Number(flag('h', '1500'))
const scroll = flag('scroll', 0)
const evalFile = flag('eval', null)
const evalJs = evalFile ? fs.readFileSync(evalFile, 'utf8') : null
const wait = Number(flag('wait', '700'))

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'shot-prof-'))
const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    '--remote-debugging-port=9333',
    'about:blank',
  ],
  { stdio: 'ignore' }
)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function cdp() {
  let ws
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9333/json/list')
      const tabs = await res.json()
      const tab = tabs.find((t) => t.type === 'page')
      if (tab) {
        ws = new WebSocket(tab.webSocketDebuggerUrl)
        break
      }
    } catch {
      /* retry */
    }
    await sleep(200)
  }
  if (!ws) throw new Error('cannot connect to chrome')
  await new Promise((r) => (ws.onopen = r))

  let id = 0
  const pending = new Map()
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data)
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg)
      pending.delete(msg.id)
    }
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const mid = ++id
      pending.set(mid, (m) => (m.error ? reject(new Error(m.error.message)) : resolve(m.result)))
      ws.send(JSON.stringify({ id: mid, method, params }))
    })
  return { send, close: () => ws.close() }
}

let code = 1
let cdpClient = null
try {
  cdpClient = await cdp()
  const { send } = cdpClient
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await send('Page.navigate', { url })
  await sleep(wait + 1500)

  const runScript = async (expr, label) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true })
    if (r.exceptionDetails) console.error(`${label} error:`, r.exceptionDetails.text, r.exceptionDetails.exception?.description ?? '')
  }

  // Scroll first so observers below the fold are already mounted
  const scrollTo = async (target) => {
    const expr = /^[\d.]+$/.test(target)
      ? `window.scrollTo(0, ${target}); window.scrollY`
      : `(document.querySelector(${JSON.stringify(target)})?.scrollIntoView({block:'start'}), window.scrollY)`
    await runScript(expr, 'scroll')
    await sleep(600)
  }

  if (scroll) await scrollTo(scroll)
  if (evalJs) {
    await runScript(evalJs, 'eval')
    await sleep(500)
  }

  // Force a repaint: React state updates after our script may not have been
  // painted into the offscreen surface yet.
  await runScript(`window.scrollBy(0, 1); window.scrollBy(0, -1);`, 'nudge')
  await send('Runtime.evaluate', {
    expression: `new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))`,
    awaitPromise: true,
  })
  await sleep(300)

  // Re-check DOM state (evaluate returns value too)
  if (evalJs) {
    const probe = await send('Runtime.evaluate', {
      expression: `document.querySelector('[data-probe]')?.textContent ?? 'no-probe'`,
    })
    void probe
  }

  const metrics = await send('Page.getLayoutMetrics')
  const fullH = Math.ceil(metrics.cssContentSize?.height ?? height)
  const captureH = has('full') ? Math.min(fullH, 16000) : height

  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: has('full'),
    clip: { x: 0, y: 0, width, height: captureH, scale: 1 },
  })
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'))
  console.log(`saved ${out} (${width}x${captureH})`)
  code = 0
} catch (e) {
  console.error(e)
} finally {
  try {
    cdpClient?.close()
  } catch {
    /* ignore */
  }
  chrome.kill()
  try {
    fs.rmSync(profile, { recursive: true, force: true })
  } catch {
    /* ignore */
  }
}
process.exit(code)
