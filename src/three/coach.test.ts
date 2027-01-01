import { describe, expect, it } from 'vitest'
// @ts-expect-error the app has no Node types; only this test reads files
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { ALTERNATIVES } from '../data/alternatives'
import { MUSCLES, musclesOf, sideOf } from '../data/muscles'
import { DAYS, FINISHER, WARMUP } from '../data/plan'
import { REP_SECONDS, TEMPO } from '../lib/tempo'
import { BODY, clipFile, hasClip, needs, SKIN, unpack, type BodyHead, type ClipHead, type Head } from './coach'
import { Motion, placeAt } from './motion'
import { paint } from './paint'

const read = <H extends Head>(file: string) => unpack<H>(readFileSync(`public/coach/${file}`))
const anims = [...new Set([WARMUP, FINISHER, ...DAYS.flatMap((d) => d.exercises)].map((e) => e.anim).concat(Object.values(ALTERNATIVES).flatMap((l) => l.map((a) => a.key))))]
const clips = await Promise.all(anims.map(async (anim) => ({ anim, clip: await read<ClipHead>(clipFile(anim)) })))
const body = await read<BodyHead>(BODY)

describe('the 3D coach', () => {
  it('has a movement and its muscles for every exercise and every alternative', () => {
    expect(anims).toHaveLength(104)
    for (const a of anims) {
      expect(hasClip(a), a).toBe(true)
      expect(musclesOf(a).length, a).toBeGreaterThan(0)
    }
    expect(Object.keys(MUSCLES).sort()).toEqual([...anims].sort())
  })

  it('names only muscles the body has, hardest working first', () => {
    for (const [a, worked] of Object.entries(MUSCLES)) {
      expect(worked[0][1], a).toBe(Math.max(...worked.map(([, share]) => share)))
      for (const [name, share] of worked) {
        expect(body.head.muscles, `${a}: ${name}`).toContain(name)
        expect(share, a).toBeGreaterThan(0)
        expect(share, a).toBeLessThanOrEqual(1)
      }
    }
  })

  it('has every file it asks for, and ships none it never uses', () => {
    const used = new Set([SKIN, ...clips.flatMap(({ anim, clip }) => [clipFile(anim), ...needs(clip.head)])])
    for (const f of used) expect(existsSync(`public/coach/${f}`), f).toBe(true)
    const files: string[] = readdirSync('public/coach')
    expect(files.filter((f) => !used.has(f))).toEqual([])
    // the whole set is downloaded once for offline use, so keep it small
    expect(files.reduce((sum, f) => sum + statSync(`public/coach/${f}`).size, 0)).toBeLessThan(7_000_000)
  })

  it('moves every joint without jumps, above the floor and inside the picture', () => {
    const faults = new Set<string>()
    for (const { anim, clip } of clips) {
      const motion = new Motion(clip)
      const [lo, hi] = clip.head.bounds
      let before: Float32Array | null = null
      for (let i = 0; i <= 120; i++) {
        motion.set(i / 120)
        const at = motion.at.now.slice()
        for (let j = 0; j < at.length; j += 3) {
          const inside = [0, 1, 2].every((c) => at[j + c] > lo[c] - 0.15 && at[j + c] < hi[c] + 0.15)
          if (!inside) faults.add(`${anim}: joint ${j / 3} leaves the picture`)
          if (!(at[j + 1] > -0.01)) faults.add(`${anim}: joint ${j / 3} is under the floor`)
          if (before && Math.hypot(at[j] - before[j], at[j + 1] - before[j + 1], at[j + 2] - before[j + 2]) > 0.15) faults.add(`${anim}: joint ${j / 3} jumps`)
        }
        before = at
      }
    }
    expect([...faults]).toEqual([])
  })

  it('follows the rep rhythm: each rep starts stretched, holds the squeeze and comes back', () => {
    for (const { anim, clip } of clips) {
      const { kind, warp } = clip.head
      if (kind !== 'rep') continue
      expect(warp!.length % 2, anim).toBe(0)
      const at = (t: number) => placeAt(clip.head, t).at
      const squeeze = at(TEMPO.lift + 0.01)
      expect(at(TEMPO.lift + TEMPO.squeeze - 0.01), anim).toBeCloseTo(squeeze, 5)
      expect(Math.abs(at(0) - squeeze), anim).toBeGreaterThan(0.05)
      // and the whole round closes: the last moment of it meets the first
      const round = (warp!.length / 2) * REP_SECONDS
      const gap = Math.abs(at(round - 1e-4) - at(0)) % 1
      expect(Math.min(gap, 1 - gap), anim).toBeLessThan(0.02)
    }
  })
})

describe('paint', () => {
  // two separate patches of skin, one on each side of the body
  const areas = { tri: new Uint16Array([0, 1, 2, 3, 4, 5]), x: new Int16Array([-9, -8, -7, 7, 8, 9]), faces: new Map([['Quads', new Uint16Array([0])], ['Calves', new Uint16Array([1])]]) }
  it('lights stronger muscles more, one alone when asked, and one side only for one-sided moves', () => {
    const all = paint(areas, [['Quads', 1], ['Calves', 0.4]])
    expect(all[0]).toBeGreaterThan(all[3])
    expect(all[3]).toBeGreaterThan(0)
    expect(paint(areas, [['Quads', 1], ['Calves', 0.4]], 'Calves')).toEqual(new Uint8Array([0, 0, 0, 255, 255, 255]))
    expect(paint(areas, [['Quads', 1], ['Calves', 1]], null, 1)[0]).toBe(0)
  })
  it('knows which moves work one side', () => {
    expect(sideOf('single_arm_row')).toBe(-1)
    expect(sideOf('back_squat')).toBe(0)
  })
})
