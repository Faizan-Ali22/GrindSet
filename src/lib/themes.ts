// The colour themes. Their palettes live in src/styles/tokens.css as [data-theme="…"] blocks; this list names them.

export type ThemeId = 'volt' | 'oxblood' | 'forge' | 'steel' | 'chalk'

export const THEMES: { id: ThemeId; name: string; blurb: string }[] = [
  { id: 'volt', name: 'Volt', blurb: 'Lime on black' },
  { id: 'oxblood', name: 'Oxblood', blurb: 'Brass gold on dark wine' },
  { id: 'forge', name: 'Forge', blurb: 'Molten orange on charcoal' },
  { id: 'steel', name: 'Steel', blurb: 'Electric blue on navy' },
  { id: 'chalk', name: 'Chalk', blurb: 'Plate red on chalk white, light' },
]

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
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', id === 'chalk' ? 'light' : 'dark')
}
