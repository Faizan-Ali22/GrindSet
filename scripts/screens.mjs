// Takes phone-sized screenshots of the built app, including every 3D form demo, and fails on any
// error in the page. SCREENS_PART=plan, swaps or looks takes only that part (the workflow runs the three side by side). Runs in .github/workflows/check.yml, which uploads the pictures for review.
// Locally: npm run build -- --base=/ && npx vite preview --port 4173 --strictPort & then node scripts/screens.mjs
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

// --print: write each screenshot into the log as a small base64 JPEG, then stop
if (process.argv.includes('--print')) {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 640, height: 900 } })
  for (const f of readdirSync('screens').filter((f) => f.endsWith('.png')).sort()) {
    await page.setContent(`<body style="margin:0;background:#000"><img id="i" style="max-width:${/^(stage|swap)-/.test(f) ? 640 : 400}px" src="data:image/png;base64,${readFileSync(`screens/${f}`).toString('base64')}"></body>`)
    const jpg = await page.locator('#i').screenshot({ type: 'jpeg', quality: 55 })
    console.log(`=== ${f} ${jpg.toString('base64')}`)
  }
  await browser.close()
  process.exit(0)
}

const URL = process.env.SCREENS_URL ?? 'http://localhost:4173/'
const OUT = 'screens'
mkdirSync(OUT, { recursive: true })

// made-up training history, relative to today, so the screens show filled-in progress
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const ago = (n) => {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}
const sessions = {}
const DAY = ['rest', 'day1', 'day2', 'day3', 'day4', 'day5', 'rest']
for (let n = 14; n >= 1; n--) {
  const d = ago(n)
  const day = DAY[d.getDay()]
  if (day === 'rest') continue
  const w = 40 + (14 - n)
  sessions[iso(d)] = {
    day,
    warmup: true,
    finisher: n % 3 !== 0,
    sets: day === 'day1' ? { d1_1: [1, 2, 3].map((i) => ({ w, r: 12 - i, done: true })), d1_4: [1, 2, 3].map(() => ({ w: 6, r: 14, done: true })) } : { [`${day.replace('day', 'd')}_1`]: [1, 2, 3].map(() => ({ w, r: 10, done: true })) },
  }
}
const demo = {
  v: 1,
  sessions,
  weights: [28, 21, 14, 7, 0].map((n, i) => ({ date: iso(ago(n)), kg: 86 - i * 0.6 })),
  settings: { weakerSide: 'left', sound: false, haptics: false, keepAwake: false, stage: 'auto' },
}

const errors = []
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const ctx = await browser.newContext({ viewport: { width: 393, height: 810 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await ctx.addInitScript((data) => {
  if (!localStorage.getItem('grindset:v1')) localStorage.setItem('grindset:v1', JSON.stringify(data))
}, demo)
const page = await ctx.newPage()
page.on('pageerror', (e) => errors.push(`page error: ${e.message}\n${(e.stack ?? '').split('\n').slice(1, 6).join('\n')}`))
page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`))

const shot = (name) => page.screenshot({ path: `${OUT}/${name}.png` })
try {
  await page.goto(URL)
  await page.waitForSelector('text=Daily quest')
  await page.waitForTimeout(600)
  await shot('01-today')

  const part = (p) => !process.env.SCREENS_PART || process.env.SCREENS_PART === p

  // every exercise of every day, the 3D stage only
  const days = ['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Rest']
  for (const [di, label] of part('plan') ? days.entries() : []) {
    await page.getByRole('radio', { name: new RegExp(`^${label}`) }).first().click()
    await page.locator('ol button').first().click()
    await page.waitForSelector('[data-stage]')
    for (let i = 0; ; i++) {
      await page.waitForFunction(() => !document.body.innerText.includes('LOADING 3D'), null, { timeout: 15000 }).catch(() => errors.push(`${label} #${i}: 3D never loaded`))
      await page.waitForTimeout(900)
      const name = await page.locator('[role=dialog] h2').innerText()
      await page.locator('[data-stage]').screenshot({ path: `${OUT}/stage-${di + 1}-${pad(i)}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png` })
      if (di === 0 && i === 1) {
        await shot('02-exercise')
        await page.locator('[role=dialog] .overflow-y-auto').evaluate((el) => el.scrollTo(0, 520))
        await page.waitForTimeout(300)
        await shot('03-exercise-sets')
        await page.locator('[role=dialog] .overflow-y-auto').evaluate((el) => el.scrollTo(0, 0))
      }
      const next = page.getByRole('button', { name: 'Next exercise' })
      if (await next.isDisabled()) break
      await next.click()
    }
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => errors.push(`${label}: exercise screen didn't close`))
  }

  // the alternatives: open the list, then try every stand-in once and take its 3D demo
  // the 3D is drawn by the processor on a build machine, which keeps the page busy: give it time
  const load = (what) => page.waitForFunction(() => !document.body.innerText.includes('LOADING 3D'), null, { timeout: 15000 }).catch(() => errors.push(`${what}: 3D never loaded`))
  const scrollTo = (y) => page.locator('[role=dialog] .overflow-y-auto').evaluate((el, y) => el.scrollTo(0, y), y)
  const panel = page.getByRole('region', { name: 'Alternatives' })
  const toggle = panel.locator('button[aria-expanded]')
  /** nothing in the list is cut off sideways, and every button is big enough to hit */
  const fits = async (what) => {
    const bad = await panel.evaluate((el) => {
      const out = []
      if (el.scrollWidth > el.clientWidth + 1) out.push('wider than the screen')
      for (const b of el.querySelectorAll('button')) {
        const r = b.getBoundingClientRect()
        if (r.height < 43.5) out.push(`"${b.innerText.slice(0, 30)}" is ${Math.round(r.height)} px tall`)
        if (b.scrollWidth > b.clientWidth + 1) out.push(`"${b.innerText.slice(0, 30)}" is cut off`)
      }
      return out
    })
    for (const b of bad) errors.push(`${what}: ${b}`)
  }
  const seen = new Set()
  let swaps = 0
  for (const [di, label] of part('swaps') ? days.entries() : []) {
    await page.getByRole('radio', { name: new RegExp(`^${label}`) }).first().click()
    await page.locator('ol button').first().click()
    await page.waitForSelector('[data-stage]')
    for (let i = 0; ; i++) {
      await toggle.click()
      // the warm-up and finisher keep the swap picked on an earlier tab: put them back first
      const back = panel.getByRole('button', { name: /^Back to/ })
      if (await back.count()) {
        await back.click()
        await page.waitForTimeout(150)
        await toggle.click()
      }
      const original = await page.locator('[role=dialog] h2').innerText()
      const names = await panel.locator('h3').allInnerTexts()
      if (names.length < 3) errors.push(`${label} ${original}: only ${names.length} alternatives`)
      await fits(`${label} ${original}`)
      if (di === 0 && i === 1) {
        await page.waitForTimeout(300)
        await scrollTo(330)
        await page.waitForTimeout(200)
        await shot('14-alternatives-open')
      }
      for (const [n, name] of names.entries()) {
        if (seen.has(name)) continue
        seen.add(name)
        if (!(await panel.locator('h3').count())) await toggle.click()
        await panel.getByRole('button', { name: `Use ${name} today` }).click()
        await page.waitForFunction((n) => document.querySelector('[role=dialog] h2')?.textContent === n, name, { timeout: 15000 })
        await load(name)
        await page.waitForTimeout(500)
        await page.locator('[data-stage]').screenshot({ path: `${OUT}/swap-${pad(di + 1)}-${pad(i)}-${n + 1}-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png` })
        await fits(name)
        swaps++
        if (name === 'Smith Machine Incline Press') {
          await shot('15-alternative-picked')
          await toggle.click()
          await fits('picked')
          await scrollTo(330)
          await page.waitForTimeout(200)
          await shot('15b-alternative-options')
          await toggle.click()
          await page.getByRole('button', { name: 'Set 1 not done' }).click()
          await scrollTo(330)
          await page.waitForTimeout(400)
          await shot('16-alternative-sets')
          await page.getByRole('button', { name: 'Set 1 done' }).click()
        }
      }
      const next = page.getByRole('button', { name: 'Next exercise' })
      if (await next.isDisabled()) break
      await next.click()
      await page.waitForFunction((o) => document.querySelector('[role=dialog] h2')?.textContent !== o, original, { timeout: 5000 }).catch(() => {})
      await page.waitForTimeout(150)
    }
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => errors.push(`${label}: exercise screen didn't close`))
    if (di === 0) await shot('17-today-with-swaps')
  }
  if (part('swaps')) {
  console.log(`tried ${swaps} alternatives`)

  // offline: with the service worker in place and the network cut, a swap and its 3D demo still work
  await page.evaluate(() => navigator.serviceWorker?.ready).catch(() => {})
  await page.waitForTimeout(1500)
  // the demos download in the background a few seconds after the app opens: wait until all of them are saved
  const demos = (await page.evaluate(() => fetch('sw.js').then((r) => r.text()))).match(/"coach\//g)?.length ?? 0
  await page.waitForFunction((n) => caches.open('grindset-coach').then((c) => c.keys()).then((k) => k.length >= n), demos, { timeout: 60000, polling: 500 }).catch(() => errors.push('offline: the 3D demos were never saved'))
  console.log(`${demos} demo files saved for offline use`)
  await ctx.setOffline(true)
  await page.reload()
  await page.waitForSelector('text=Daily quest', { timeout: 8000 }).catch(() => errors.push("offline: the app didn't open"))
  await page.getByRole('radio', { name: /^Lower/ }).first().click()
  await page.locator('ol button').nth(1).click()
  await toggle.click()
  await panel.getByRole('button', { name: /^Use / }).first().click()
  await load('offline swap')
  if (await page.getByText("isn't saved on your phone").count()) errors.push('offline: the swap has no 3D demo')
  await page.waitForTimeout(700)
  await shot('18-offline-swap')
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => {})
  await ctx.setOffline(false)

  // a swap kept for every week shows on the Week screen, and the strip names the workout picked for today
  const main = page.getByRole('navigation', { name: 'Main' })
  await page.getByRole('radio', { name: /^Push/ }).first().click()
  await page.locator('ol button').nth(1).click()
  const kept = await page.locator('[role=dialog] h2').innerText()
  await toggle.click()
  await panel.getByText('Use this every week').click()
  await page.getByRole('button', { name: 'Close', exact: true }).click()
  await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => {})
  await main.getByRole('button', { name: 'Week' }).click()
  const push = page.getByRole('button', { name: /Chest, Shoulders/ })
  if ((await push.getAttribute('aria-expanded')) !== 'true') await push.click()
  await page.waitForTimeout(400)
  const list = await push.locator('xpath=..').innerText()
  if (!list.toLowerCase().includes(kept.toLowerCase()) || !list.includes('Instead of Incline Press')) errors.push(`Week doesn't show the weekly swap ${kept}`)
  if (!(await page.getByTitle('Today', { exact: true }).innerText()).includes('Push')) errors.push('Week strip: today is not named Push')
  await shot('20-week-with-swap')
  }

  for (const [i, tab] of part('plan') ? ['Week', 'Progress', 'Settings'].entries() : []) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: tab }).click()
    await page.waitForTimeout(500)
    await shot(`0${i + 4}-${tab.toLowerCase()}`)
  }

  // every theme: the picker, Today and one 3D demo, so a palette that reads badly shows up here
  const nav = page.getByRole('navigation', { name: 'Main' })
  for (const theme of !part('looks') ? [] : ['Oxblood', 'Forge', 'Steel', 'Chalk', 'Dusk', 'Lagoon', 'Mono', 'Matcha', 'Sakura', 'OLED', 'Phoenix', 'Crimson', 'Abyss', 'Electric', 'Midnight', 'Volt']) {
    await nav.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('radio', { name: new RegExp(`^${theme}`) }).click()
    await page.waitForTimeout(300)
    await page.getByRole('radiogroup', { name: 'Theme' }).screenshot({ path: `${OUT}/08-picker-${theme.toLowerCase()}.png` })
    await nav.getByRole('button', { name: 'Today' }).click()
    await page.waitForTimeout(400)
    await shot(`09-theme-${theme.toLowerCase()}`)
    await page.locator('ol button').first().click()
    await page.waitForSelector('[data-stage]')
    await page.waitForFunction(() => !document.body.innerText.includes('LOADING 3D'), null, { timeout: 15000 }).catch(() => errors.push(`${theme}: 3D never loaded`))
    await page.waitForTimeout(900)
    await shot(`10-sheet-${theme.toLowerCase()}`)
    await toggle.click()
    await scrollTo(330)
    await page.waitForTimeout(200)
    await shot(`19-alternatives-${theme.toLowerCase()}`)
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => errors.push(`${theme}: exercise screen didn't close`))
  }

  // every style on the Volt theme: Today, Progress and an exercise
  if (part('looks')) {
    await nav.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('radiogroup', { name: 'Style' }).screenshot({ path: `${OUT}/11-style-picker.png` })
  }
  for (const style of !part('looks') ? [] : ['Brutal', 'Liquid glass', 'Cyber', 'Cartoon', 'Glass', 'Minimal', 'Clay', 'Paper', 'Terminal', 'Pixel', 'Tactile', 'Bento', 'Neubrutalism', 'Memphis', 'Gen Z chaos', 'Motion', 'HUD']) {
    const slug = style.toLowerCase().replace(/ /g, '-')
    await nav.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('radio', { name: new RegExp(`^${style}`) }).click()
    await page.waitForTimeout(200)
    await page.getByRole('radiogroup', { name: 'Style' }).screenshot({ path: `${OUT}/13-picker-under-${slug}.png` })
    await nav.getByRole('button', { name: 'Today' }).click()
    await page.waitForTimeout(400)
    await shot(`12-style-${slug}-today`)
    await nav.getByRole('button', { name: 'Progress' }).click()
    await page.waitForTimeout(400)
    await shot(`12-style-${slug}-progress`)
    await nav.getByRole('button', { name: 'Today' }).click()
    await page.locator('ol button').first().click()
    await page.waitForSelector('[data-stage]')
    await page.waitForFunction(() => !document.body.innerText.includes('LOADING 3D'), null, { timeout: 15000 }).catch(() => errors.push(`${style}: 3D never loaded`))
    await page.waitForTimeout(900)
    await shot(`12-style-${slug}-exercise`)
    await toggle.click()
    await fits(style)
    await scrollTo(330)
    await page.waitForTimeout(200)
    await shot(`20-alternatives-${slug}`)
    await page.getByRole('button', { name: 'Close', exact: true }).click()
    await page.waitForSelector('[role=dialog]', { state: 'detached', timeout: 5000 }).catch(() => errors.push(`${style}: exercise screen didn't close`))
  }

} catch (e) {
  errors.push(`script: ${e.message.split('\n')[0]}`)
  await shot('failed').catch(() => {})
}
await browser.close()
// show the built code around each place an error came from, so a minified stack can still be read
for (const [, url, line, col] of errors.join('\n').matchAll(/(http:\/\/localhost:4173\/[^\s:)]+):(\d+):(\d+)/g)) {
  const text = await fetch(url).then((r) => r.text()).catch(() => '')
  const src = text.split('\n')[Number(line) - 1] ?? ''
  errors.push(`at ${url.split('/').pop()}:${line}:${col}: ...${src.slice(Math.max(0, col - 160), Number(col) + 80)}...`)
}
writeFileSync(`${OUT}/errors.txt`, errors.join('\n') || 'none')
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log('screens done')
