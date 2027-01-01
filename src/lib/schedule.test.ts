import { describe, expect, it } from 'vitest'
import { DAYS, FINISHER, WARMUP } from '../data/plan'
import { dayFor, EXERCISES, minSets, targetRange, weekdaysOf } from './schedule'
import { weekStart } from './dates'
import { hasClip } from '../three/coach'

describe('the plan', () => {
  it('runs Push Monday to Lower Friday and rests at the weekend', () => {
    expect(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'].map((d) => dayFor(d).label)).toEqual([
      'Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Rest', 'Rest',
    ])
  })

  it('follows the chosen Push day: Wednesday puts rest on Monday and Tuesday', () => {
    // Mon 21 … Sun 27 Dec 2026
    expect(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'].map((d) => dayFor(d, 3).label)).toEqual([
      'Rest', 'Rest', 'Push', 'Pull', 'Legs', 'Upper', 'Lower',
    ])
    expect(weekdaysOf('day1', 3)).toEqual([3])
    expect(weekdaysOf('day5', 3)).toEqual([0])
    expect(weekdaysOf('rest', 3)).toEqual([1, 2])
    expect(weekdaysOf('rest')).toEqual([6, 0])
  })

  it('starts the week on the Push day', () => {
    expect(weekStart('2026-12-27')).toBe('2026-12-21')
    expect(weekStart('2026-12-22', 3)).toBe('2026-12-16')
    expect(weekStart('2026-12-23', 3)).toBe('2026-12-23')
  })

  it('keeps every exercise id unique, so saved logs always point at one exercise', () => {
    const ids = [WARMUP, FINISHER, ...DAYS.flatMap((d) => d.exercises)].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(Object.keys(EXERCISES)).toHaveLength(ids.length)
  })

  it('has a 3D demo for every exercise', () => {
    for (const e of Object.values(EXERCISES)) expect(hasClip(e.anim), e.name).toBe(true)
  })

  it('keeps the plan as written', () => {
    const push = DAYS[0].exercises.map((e) => `${e.name} ${e.scheme} ${e.rest}`)
    expect(push).toEqual([
      'Incline Press 3 × 8–12 1.5–2 min',
      'Flat Press 3 × 8–12 1.5–2 min',
      'Barbell Overhead Press 3 × 8–10 1.5–2 min',
      'Lateral Raise 3 × 12–15 1 min',
      'Pec Fly (Optional) 2 × 12–15 1 min',
      'Cable Triceps Pushdown 3 × 10–12 1 min',
      'Overhead DB Triceps Extension 2–3 × 10–12 1 min',
    ])
    expect(DAYS.find((d) => d.id === 'day5')!.exercises[0]).toMatchObject({ name: 'Deadlift', scheme: '3 × 5–6', restSec: 120 })
  })

  it('reads target ranges and minimum sets from the scheme', () => {
    expect(targetRange('3 × 8–12')).toEqual({ min: 8, max: 12 })
    expect(targetRange('3 × 10–12 / arm')).toEqual({ min: 10, max: 12 })
    expect(targetRange('3 × 30–45 sec')).toEqual({ min: 30, max: 45 })
    expect(targetRange('5 min')).toBeNull()
    expect(minSets(EXERCISES.d1_7)).toBe(2)
    expect(minSets(EXERCISES.d1_1)).toBe(3)
    expect(minSets(WARMUP)).toBe(1)
  })
})
