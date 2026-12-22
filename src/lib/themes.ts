// The colour themes. Their palettes live in src/styles/tokens.css as [data-theme="…"] blocks; this list names them.

export type ThemeId = 'volt' | 'oxblood' | 'forge' | 'steel' | 'chalk' | 'dusk' | 'lagoon' | 'mono' | 'matcha' | 'sakura' | 'oled' | 'phoenix' | 'crimson' | 'abyss' | 'electric' | 'midnight'

export const THEMES: { id: ThemeId; name: string; blurb: string }[] = [
  { id: 'volt', name: 'Volt', blurb: 'Lime on black' },
  { id: 'oxblood', name: 'Oxblood', blurb: 'Brass gold on dark wine' },
  { id: 'forge', name: 'Forge', blurb: 'Molten orange on charcoal' },
  { id: 'steel', name: 'Steel', blurb: 'Electric blue on navy' },
  { id: 'chalk', name: 'Chalk', blurb: 'Plate red on chalk white, light' },
  { id: 'dusk', name: 'Dusk', blurb: 'Coral sunset on plum night' },
  { id: 'lagoon', name: 'Lagoon', blurb: 'Clear teal on deep water' },
  { id: 'mono', name: 'Mono', blurb: 'Black and white, one red spark' },
  { id: 'oled', name: 'OLED', blurb: 'True black, neon mint, saves battery' },
  { id: 'phoenix', name: 'Phoenix', blurb: 'Fire orange and gold on black' },
  { id: 'crimson', name: 'Crimson', blurb: 'Blood red on black' },
  { id: 'abyss', name: 'Abyss', blurb: 'Cyan glow on deep ocean blue' },
  { id: 'electric', name: 'Electric', blurb: 'Violet charge with a cyan spark' },
  { id: 'midnight', name: 'Midnight', blurb: 'Hot pink neon on indigo night' },
  { id: 'matcha', name: 'Matcha', blurb: 'Tea green on cream, light' },
  { id: 'sakura', name: 'Sakura', blurb: 'Cherry pink on blossom white, light' },
]

export type StyleId = 'hud' | 'brutal' | 'liquid' | 'cyber' | 'cartoon' | 'glass' | 'minimal' | 'clay' | 'paper' | 'terminal' | 'pixel' | 'tactile' | 'bento' | 'neubrutal' | 'memphis' | 'genz' | 'motion'

/** the styles: shapes, borders, shadows and type feel, defined in src/styles/styles.css */
export const STYLES: { id: StyleId; name: string; blurb: string }[] = [
  { id: 'hud', name: 'HUD', blurb: 'The original: thin lines, corner ticks' },
  { id: 'brutal', name: 'Brutal', blurb: 'Square, thick outlines, hard shadows' },
  { id: 'liquid', name: 'Liquid glass', blurb: 'Pills and clear glossy panels' },
  { id: 'cyber', name: 'Cyber', blurb: 'Cut corners, glow, scanlines' },
  { id: 'cartoon', name: 'Cartoon', blurb: 'Chunky, rounded, sticker shadows' },
  { id: 'glass', name: 'Glass', blurb: 'Frosted panels over soft colour' },
  { id: 'minimal', name: 'Minimal', blurb: 'No lines, quiet type, lots of calm' },
  { id: 'clay', name: 'Clay', blurb: 'Soft puffy shapes that squish' },
  { id: 'paper', name: 'Paper', blurb: 'A printed log with ink lines' },
  { id: 'terminal', name: 'Terminal', blurb: 'Code-screen type, blinking cursor' },
  { id: 'pixel', name: 'Pixel', blurb: 'Arcade blocks with notched corners' },
  { id: 'tactile', name: 'Tactile', blurb: 'Rubbery controls that squash when pressed' },
  { id: 'bento', name: 'Bento', blurb: 'Calm rounded tiles and pill labels' },
  { id: 'neubrutal', name: 'Neubrutalism', blurb: 'Colour cards, chunky outlines, hard shadows' },
  { id: 'memphis', name: 'Memphis', blurb: '80s pattern, lopsided shapes, slanted type' },
  { id: 'genz', name: 'Gen Z chaos', blurb: 'Tilted stickers and glitchy headings' },
  { id: 'motion', name: 'Motion', blurb: 'Everything glides in and springs back' },
]

export const isStyle = (v: unknown): v is StyleId => STYLES.some((s) => s.id === v)

/** switches the page to a style; pure CSS, so nothing else to do */
export function applyStyle(id: StyleId) {
  document.documentElement.dataset.style = id
}

/** the light themes */
export const LIGHT = new Set<ThemeId>(['chalk', 'matcha', 'sakura'])

export const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v)

/** the current theme's colour for a token, e.g. accent('--color-volt') */
export function cssColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

/** switches the page to a theme, and the phone's status bar and the page edge with it */
export function applyTheme(id: ThemeId) {
  const root = document.documentElement
  root.dataset.theme = id
  const bg = cssColor('--color-bg')
  if (bg) root.style.background = bg
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', LIGHT.has(id) ? 'light' : 'dark')
}
