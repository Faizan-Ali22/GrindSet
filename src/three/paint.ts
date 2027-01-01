// How strongly every point of the skin takes the muscle colour. Follows web/src/player/paint.ts of talktofit-3d-exercises (MIT).
import type { Worked } from '../data/muscles'

export interface Areas {
  /** corners of every triangle on the seamless skin */
  tri: Uint16Array
  /** muscle name -> its triangles */
  faces: Map<string, Uint16Array>
  /** left-right place of every point, to light one side only */
  x: Int16Array
}

/** 0..255 for every point of the seamless skin. `only` shows one muscle; `side` -1 or 1 keeps to one half of the body */
export function paint({ tri, faces, x }: Areas, worked: Worked, only: string | null = null, side: -1 | 0 | 1 = 0): Uint8Array {
  const points = x.length
  const level = new Float32Array(points)
  const share = new Float32Array(points)
  for (let i = 0; i < tri.length; i++) share[tri[i]]++
  const used = new Uint8Array(tri.length / 3)
  for (const [name, strength] of worked) {
    // the shader fades with smoothstep; this is its inverse
    const on = only === null ? strength : only === name ? 1 : 0
    const v = 0.5 - Math.sin(Math.asin(1 - 2 * on) / 3)
    for (const f of faces.get(name) ?? []) {
      // a triangle belongs to the first muscle that names it (the upper chest before the chest)
      if (used[f]) continue
      used[f] = 1
      if (side && x[tri[3 * f]] * side < 0) continue
      for (let c = 0; c < 3; c++) level[tri[3 * f + c]] += v
    }
  }
  for (let i = 0; i < points; i++) level[i] *= share[i] = 1 / Math.max(1, share[i])
  // soften the edges along the skin only, so that a hand on the chest doesn't pick up its colour
  const next = new Float32Array(points)
  for (let pass = 0; pass < 6; pass++) {
    for (let i = 0; i < tri.length; i += 3) {
      const sum = (level[tri[i]] + level[tri[i + 1]] + level[tri[i + 2]]) / 3
      if (sum === 0) continue
      next[tri[i]] += sum
      next[tri[i + 1]] += sum
      next[tri[i + 2]] += sum
    }
    for (let i = 0; i < points; i++) level[i] = next[i] * share[i]
    next.fill(0)
  }
  const out = new Uint8Array(points)
  for (let i = 0; i < points; i++) out[i] = Math.round(255 * Math.min(1, level[i]))
  return out
}
