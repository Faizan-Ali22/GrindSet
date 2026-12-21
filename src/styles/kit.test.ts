// The kit is built from tokens only: a raw colour here would drift from the palette in src/styles/tokens.css.
import { describe, expect, it } from 'vitest'
import kitCss from './kit.css?raw'
import tokensCss from './tokens.css?raw'
import stylesCss from './styles.css?raw'
import { STYLES, THEMES } from '../lib/themes'

const files: Record<string, string> = { 'kit.css': kitCss, 'tokens.css': tokensCss, 'styles.css': stylesCss }
const read = (f: string) => files[f].replace(/\/\*[\s\S]*?\*\//g, '')

describe('design kit', () => {
  it('has no raw colours in kit.css or styles.css', () => {
    for (const f of ['kit.css', 'styles.css']) expect(read(f).match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/gi), f).toBeNull()
  })

  it('styles every style listed in src/lib/themes.ts', () => {
    for (const s of STYLES.filter((x) => x.id !== 'hud')) expect(read('styles.css'), s.id).toContain(`[data-style="${s.id}"] {`)
  })

  it('defines every token the kit uses', () => {
    const tokens = read('tokens.css')
    for (const [, name] of read('kit.css').matchAll(/var\((--[\w-]+)\)/g)) expect(tokens, name).toContain(`${name}:`)
  })

  it('gives every theme every colour token, and lists the same themes as src/lib/themes.ts', () => {
    const tokens = read('tokens.css')
    const base = tokens.slice(tokens.indexOf('@theme'), tokens.indexOf('}', tokens.indexOf('@theme')))
    const colours = [...base.matchAll(/(--color-[\w-]+):/g)].map((m) => m[1])
    const blocks = [...tokens.matchAll(/\[data-theme=["']?(\w+)["']?\]\s*\{([^}]*)\}/g)]
    expect(blocks.map((b) => b[1]).sort()).toEqual(THEMES.map((t) => t.id).sort())
    for (const [, name, body] of blocks) for (const c of colours) expect(body, `${name} ${c}`).toContain(`${c}:`)
  })
})
