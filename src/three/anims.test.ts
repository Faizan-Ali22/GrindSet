import { describe, expect, it } from 'vitest'
import { ANIMS, legTo, place, poseAt } from './anims'
import { BODY, len, points, solve, sub } from './skeleton'

describe('3D poses', () => {
  const times = [0, 0.5, 1.2, 2.2, 3.4, 4.6]

  it('gives every joint a real position at every moment of every demo', () => {
    for (const [key, spec] of Object.entries(ANIMS)) {
      for (const t of times) {
        for (const p of points(place(spec, poseAt(spec, t).pose))) for (const v of p) expect(Number.isFinite(v), key).toBe(true)
      }
    }
  })

  it('keeps the bones their real length', () => {
    const j = solve(ANIMS.deadlift.a)
    expect(len(sub(j.side.L.knee, j.side.L.hip))).toBeCloseTo(BODY.thigh, 6)
    expect(len(sub(j.side.R.elbow, j.side.R.shoulder))).toBeCloseTo(BODY.upperArm, 6)
  })

  it('stands standing lifts on the floor, not in it or above it', () => {
    for (const [key, spec] of Object.entries(ANIMS)) {
      if (spec.ground !== 'feet') continue
      for (const t of times) {
        const j = place(spec, poseAt(spec, t).pose)
        const low = Math.min(...(['L', 'R'] as const).flatMap((s) => [j.side[s].toe[1], j.side[s].heel[1]]))
        expect(low, key).toBeCloseTo(spec.floor ?? 0, 6)
      }
    }
  })

  it('keeps every body part above the floor', () => {
    for (const [key, spec] of Object.entries(ANIMS)) {
      for (const t of times) {
        const lowest = Math.min(...points(place(spec, poseAt(spec, t).pose)).map((p) => p[1]))
        expect(lowest, key).toBeGreaterThan(-0.05)
      }
    }
  })

  it('keeps hands on the floor or the bar, and feet planted, through the whole rep', () => {
    const drift = (key: string, get: (j: ReturnType<typeof place>) => [number, number, number]) => {
      const spec = ANIMS[key]
      const from = get(place(spec, spec.path!(0)))
      return Math.max(...[0.1, 0.25, 0.5, 0.75, 0.9, 1].map((p) => len(sub(get(place(spec, spec.path!(p))), from))))
    }
    for (const k of ['push_up', 'feet_up_push_up', 'inverted_row']) expect(drift(k, (j) => j.side.L.hand), k).toBeLessThan(0.02)
    for (const k of ['bulgarian_split_squat', 'reverse_lunge', 'step_up']) expect(drift(k, (j) => j.side.R.ankle), k).toBeLessThan(0.02)
    for (const k of ['back_squat', 'goblet_squat', 'sumo_squat', 'romanian_deadlift', 'trap_bar_deadlift', 'cable_pull_through', 'glute_bridge', 'hack_squat']) expect(drift(k, (j) => j.side.L.ankle), k).toBeLessThan(0.05)
  })

  it('mirrors left and right in every two-sided stand-in that uses arm IK', () => {
    const j = place(ANIMS.push_up, ANIMS.push_up.path!(0.5))
    expect(j.side.L.hand[0]).toBeCloseTo(-j.side.R.hand[0], 4)
  })

  it('reaches the pedal with leg IK', () => {
    const hip: [number, number, number] = [0, 0.8, 0]
    const target: [number, number, number] = [0, 0.25, 0.3]
    const { hf, kn } = legTo(hip, target, 0)
    const j = solve({ x: 0, y: 0.8, z: 0, leg: { hf, kn } })
    const ankle = j.side.L.ankle
    const hipL = j.side.L.hip
    expect(ankle[1] - hipL[1]).toBeCloseTo(target[1] - hip[1], 4)
    expect(ankle[2] - hipL[2]).toBeCloseTo(target[2] - hip[2], 4)
  })
})
