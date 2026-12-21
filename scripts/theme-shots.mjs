// Preview only (not for main): screenshots of the app in each candidate colour theme.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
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
  settings: { weakerSide: 'left', sound: false, haptics: false, keepAwake: false, stage: 'off' },
}


const T = (bg, panel, panel2, line, line2, ink, muted, faint, volt, voltDim, ember, voltRgb, voltDeep, extra = '') => `:root{
--color-bg:${bg};--color-panel:${panel};--color-panel-2:${panel2};--color-line:${line};--color-line-2:${line2};
--color-ink:${ink};--color-muted:${muted};--color-faint:${faint};--color-volt:${volt};--color-volt-dim:${voltDim};--color-ember:${ember};
--color-volt-wash:rgb(${voltRgb} / 0.07);--color-volt-tint:rgb(${voltRgb} / 0.12);--color-volt-deep:${voltDeep};--color-select:rgb(${voltRgb} / 0.35);${extra}}`
const THEMES = {
  '1-volt': '',
  '2-forge': T('#100d0b', '#191512', '#221c18', '#2f2822', '#433930', '#f4ede4', '#b5aa9e', '#8f8478', '#ff8a2b', '#c4661b', '#ffd166', '255 138 43', '#2a1608'),
  '3-steel': T('#0a0e14', '#111722', '#18202d', '#232c3a', '#334055', '#e8eef7', '#a0adbf', '#7d8a9c', '#4d8dff', '#2f63c4', '#ffb547', '77 141 255', '#0b1a33'),
  '4-oxblood': T('#110a0c', '#1a1013', '#23161b', '#34222a', '#48313b', '#f3e9e4', '#bca9a7', '#958281', '#e0b85a', '#a8873c', '#ef5b50', '224 184 90', '#241a08'),
  '5-chalk': T('#f1eee7', '#fbfaf6', '#ebe7de', '#ddd7cb', '#c5bdae', '#161618', '#55534e', '#6b6862', '#d3262e', '#a61d24', '#1f5fd1', '211 38 46', '#fde8e8',
    '--color-bad:#b3261e;--color-bad-deep:#fbe3e1;--color-bad-ink:#6b1410;--color-dot:rgb(0 0 0 / 0.05);--color-shade:rgb(0 0 0 / 0.08);'),
}
mkdirSync('screens', { recursive: true })
const browser = await chromium.launch()
for (const [name, css] of Object.entries(THEMES)) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 810 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await ctx.addInitScript((data) => localStorage.setItem('grindset:v1', JSON.stringify(data)), demo)
  const page = await ctx.newPage()
  await page.goto(URL)
  await page.waitForSelector('text=Daily quest')
  if (css) await page.addStyleTag({ content: css })
  await page.waitForTimeout(500)
  await page.screenshot({ path: `screens/${name}-a-today.png` })
  await page.getByRole('button', { name: 'Progress', exact: true }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: `screens/${name}-b-progress.png` })
  await page.getByRole('button', { name: 'Today', exact: true }).click()
  await page.locator('ol button').nth(1).click()
  await page.waitForTimeout(700)
  await page.screenshot({ path: `screens/${name}-c-exercise.png` })
  await ctx.close()
}
await browser.close()
