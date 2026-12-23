// Measures how the built app feels on a mid-range phone: 4x slower CPU, 393x810 screen, made-up training data.
// Prints one "PERF {json}" line per URL. Runs in .github/workflows/check.yml when the perf input is on.
// Locally: npm run build -- --base=/ && npx vite preview --port 4173 --strictPort & then node scripts/perf.mjs [url ...]
import { chromium } from 'playwright'

const urls = process.argv.slice(2).length ? process.argv.slice(2) : ['http://localhost:4173/']
const STYLES = ['hud', 'brutal', 'liquid', 'cyber', 'cartoon', 'glass', 'minimal', 'clay', 'paper', 'terminal', 'pixel', 'tactile', 'bento', 'neubrutal', 'memphis', 'genz', 'motion']

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
function demo(style = 'hud', theme = 'volt', stage = 'off', startDay = 1) {
  const sessions = {}
  const DAY = ['rest', 'day1', 'day2', 'day3', 'day4', 'day5', 'rest']
  for (let n = 60; n >= 1; n--) {
    const d = new Date()
    d.setDate(d.getDate() - n)
    const day = DAY[d.getDay()]
    if (day === 'rest') continue
    const k = day.replace('day', 'd')
    sessions[iso(d)] = { day, warmup: true, finisher: true, sets: Object.fromEntries([1, 2, 3, 4].map((i) => [`${k}_${i}`, [1, 2, 3].map(() => ({ w: 40 + i, r: 10, done: true }))])) }
  }
  return { v: 1, sessions, weights: [], settings: { weakerSide: 'left', sound: false, haptics: false, keepAwake: false, stage, theme, style, startDay } }
}

/** main-thread time (ms) the page spent on tasks, script, layout and style while `act` runs */
async function busy(cdp, act) {
  const get = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const a = await get()
  await act()
  const b = await get()
  const d = (k) => Math.round((b[k] - a[k]) * 1000)
  return { taskMs: d('TaskDuration'), scriptMs: d('ScriptDuration'), layoutMs: d('LayoutDuration'), styleMs: d('RecalcStyleDuration') }
}

/** frames drawn and the slowest gap while `act` runs, from inside the page, plus main-thread time */
async function frames(page, act, retry = true) {
  const cdp = page.__cdp
  await page.evaluate(() => {
    window.__f = []
    const loop = (t) => {
      window.__f.push(t)
      if (window.__f.length < 5000) window.__raf = requestAnimationFrame(loop)
    }
    window.__raf = requestAnimationFrame(loop)
  })
  const t0 = Date.now()
  const main = await busy(cdp, act)
  const ms = Date.now() - t0
  const f = await page.evaluate(() => (cancelAnimationFrame(window.__raf), window.__f))
  // the page reloaded underneath us (a service worker taking over): settle and measure again
  if (!f) {
    if (!retry) return null
    await page.waitForTimeout(1500)
    return frames(page, act, false)
  }
  const gaps = f.slice(1).map((t, i) => t - f[i])
  return { fps: Math.round((f.length / ms) * 1000), worstFrameMs: Math.round(Math.max(0, ...gaps)), jankyFrames: gaps.filter((g) => g > 50).length, ...main }
}

async function scroll(page) {
  for (let i = 0; i < 24; i++) {
    await page.mouse.wheel(0, i < 12 ? 120 : -120)
    await page.waitForTimeout(60)
  }
}

/** ms from a click until the next frame after the page changed */
async function clickToPaint(page, locator) {
  await page.evaluate(() => (window.__t = 0))
  const box = await locator.boundingBox()
  const t0 = await page.evaluate(() => performance.now())
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  const t1 = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(performance.now())))))
  return Math.round(t1 - t0)
}

const browser = await chromium.launch()
for (const url of urls) {
  const out = { url }
  const run = async (style, fn, stage = 'off', startDay = 1) => {
    const ctx = await browser.newContext({ viewport: { width: 393, height: 810 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
    await ctx.addInitScript((d) => localStorage.setItem('grindset:v1', JSON.stringify(d)), demo(style, 'volt', stage, startDay))
    const page = await ctx.newPage()
    const cdp = await ctx.newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await cdp.send('Performance.enable')
    page.__cdp = cdp
    try {
      return await fn(page)
    } finally {
      await ctx.close()
    }
  }

  // start-up and the main interactions, on the default look
  Object.assign(
    out,
    await run('hud', async (page) => {
      const t0 = Date.now()
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForSelector('text=Daily quest')
      const ready = Date.now() - t0
      const paint = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('paint').map((p) => [p.name, Math.round(p.startTime)])))
      const js = await page.evaluate(() => Math.round(performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.js')).reduce((a, r) => a + (r.transferSize || r.encodedBodySize || 0), 0) / 1024))
      await page.waitForTimeout(800)
      const scrollToday = await frames(page, () => scroll(page))
      const nav = page.getByRole('navigation', { name: 'Main' })
      const tabs = {}
      for (const t of ['Week', 'Progress', 'Settings', 'Today']) tabs[t] = await clickToPaint(page, nav.getByRole('button', { name: t }))
      const openSheet = await clickToPaint(page, page.locator('ol button').nth(1))
      await page.waitForSelector('[role=dialog]')
      await page.waitForTimeout(500)
      // the alternatives, on builds that have them: opening the list and picking one
      const swapBtn = page.getByRole('button', { name: /do this one/ })
      let openSwapsMs = null, pickSwapMs = null
      if (await swapBtn.count()) {
        openSwapsMs = await clickToPaint(page, swapBtn)
        const use = page.getByRole('button', { name: /^Use .* today$/ }).first()
        await use.scrollIntoViewIfNeeded()
        pickSwapMs = await clickToPaint(page, use)
        await page.waitForTimeout(400)
        await page.getByRole('button', { name: 'Set 1 not done' }).scrollIntoViewIfNeeded()
      }
      const tick = await clickToPaint(page, page.getByRole('button', { name: 'Set 1 not done' }))
      // the rest timer is now counting: how smooth is scrolling the sheet while it runs
      const scrollWhileResting = await frames(page, async () => {
        const dialog = page.locator('[role=dialog]')
        const b = await dialog.boundingBox()
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
        await scroll(page)
      })
      // three quiet seconds with the rest timer counting: how much work the page does on its own
      const idleWhileResting = await busy(page.__cdp, () => page.waitForTimeout(3000))
      return { idleWhileResting, readyMs: ready, firstPaintMs: paint['first-contentful-paint'], jsKB: js, scrollToday, tabMs: tabs, openSheetMs: openSheet, openSwapsMs, pickSwapMs, tickMs: tick, scrollWhileResting }
    }),
  )

  // the 3D coach doing reps for three seconds: frames drawn, slowest gap and main-thread time,
  // with a check that it was really on screen and moving while measured
  out.coach = await run(
    'hud',
    async (page) => {
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForSelector('text=Daily quest')
      await page.waitForTimeout(800)
      // today is the Push day, so this opens the first press (after the warm-up)
      await page.locator('ol button').nth(1).click()
      await page.waitForSelector('[role=dialog]')
      await page.waitForFunction(() => !document.body.innerText.includes('LOADING 3D'), null, { timeout: 20000 }).catch(() => {})
      await page.waitForTimeout(800)
      const canvas = page.locator('[role=dialog] canvas').first()
      const drawn = (await canvas.count()) > 0
      const a = drawn ? await canvas.screenshot() : null
      const res = await frames(page, () => page.waitForTimeout(3000))
      const b = drawn ? await canvas.screenshot() : null
      const ratio = drawn ? await canvas.evaluate((c) => Math.round((c.width / c.clientWidth) * 100) / 100) : null
      return { ...res, drawn, moving: !!a && !!b && !a.equals(b), ratio }
    },
    'auto',
    new Date().getDay(),
  )

  // scrolling cost of each style
  out.scrollByStyle = {}
  for (const style of STYLES) {
    out.scrollByStyle[style] = await run(style, async (page) => {
      await page.goto(url, { waitUntil: 'load' })
      await page.waitForSelector('text=Daily quest')
      await page.waitForTimeout(800)
      return frames(page, () => scroll(page))
    })
  }
  console.log(`PERF ${JSON.stringify(out)}`)
}
await browser.close()
