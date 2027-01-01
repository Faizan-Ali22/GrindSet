import { describe, expect, it } from 'vitest'
import { ALTERNATIVES } from '../data/alternatives'
import { MOVES } from '../data/moves'
import { DAYS, FINISHER, WARMUP } from '../data/plan'
import { hasClip } from '../three/coach'
import { data, fullPush, session, set } from '../test/fixtures'
import { exportJson, importJson, validate } from './io'
import { history, isCleared, lastTime, records, startWeight, streak, suggest, totalXp } from './progress'
import { minSets, targetRange } from './schedule'
import { setsOf } from './store'
import { active, altsFor, chosen, exerciseById, fatLossOf, gearOf, PLAN, slotDone, swapped } from './swaps'

/** every entry of every day, warm-up, finisher and rest day included */
const ALL = [WARMUP, FINISHER, ...DAYS.flatMap((d) => d.exercises)]
const plan = (id: string) => ALL.find((e) => e.id === id)!

describe('alternatives cover the whole plan', () => {
  it('gives every exercise of every day at least three', () => {
    expect(ALL).toHaveLength(35)
    for (const e of ALL) expect(altsFor(e).length, e.name).toBeGreaterThanOrEqual(3)
  })

  it('lists nothing that is not in the plan', () => {
    const anims = new Set(ALL.map((e) => e.anim))
    for (const k of Object.keys(ALTERNATIVES)) expect(anims.has(k), k).toBe(true)
  })

  it("puts Faizan's own swaps first", () => {
    const first = (id: string) => swapped(plan(id), altsFor(plan(id))[0].key).name
    expect(first('d1_7')).toBe('Overhead Cable Triceps Extension')
    expect(first('d1_1')).toBe('Smith Machine Incline Press')
    expect(first('d1_2')).toBe('Smith Machine Flat Press')
    expect(first('d2_5')).toBe('Barbell Curl')
    expect(MOVES.barbell_curl.stance).toBe('Standing')
  })

  it('gives each one a name, gear, position, cues, an impact on both goals and its own 3D demo', () => {
    for (const slot of ALL)
      for (const a of altsFor(slot)) {
        const e = swapped(slot, a.key)
        const at = `${slot.name} -> ${a.key}`
        expect(e.id, at).toBe(`${slot.id}__${a.key}`)
        expect(e.id.length, at).toBeLessThanOrEqual(60)
        expect(e.name, at).not.toBe(slot.name)
        expect(e.cues.length, at).toBeGreaterThanOrEqual(2)
        expect(gearOf(a.key), at).toContain(' · ')
        expect(a.muscle.length, at).toBeGreaterThan(30)
        expect(fatLossOf(a).length, at).toBeGreaterThan(20)
        expect(hasClip(a.key), at).toBe(true)
      }
  })

  it('promises no numbers or percentages', () => {
    for (const a of Object.values(ALTERNATIVES).flat()) expect(`${a.muscle} ${a.fatLoss ?? ''}`, a.key).not.toMatch(/%|percent|guarantee|\bkcal|calories/i)
  })

  it('has no unused movement', () => {
    const used = new Set(Object.values(ALTERNATIVES).flat().map((a) => a.key))
    for (const k of Object.keys(MOVES)) expect(used.has(k), k).toBe(true)
  })

  it('never offers something already in that day, or the same stand-in for two exercises of a day', () => {
    for (const d of DAYS) {
      const seen = new Set(d.exercises.map((e) => e.anim))
      for (const e of d.exercises)
        for (const a of altsFor(e)) {
          expect(seen.has(a.key), `${d.label}: ${a.key}`).toBe(false)
          seen.add(a.key)
        }
    }
  })

  it("keeps the plan's number of sets and rest, and a rep range it can read", () => {
    for (const slot of ALL)
      for (const a of altsFor(slot)) {
        const e = swapped(slot, a.key)
        expect(e.sets).toBe(slot.sets)
        expect(minSets(e), e.id).toBe(minSets(slot))
        if (slot.scheme.includes('×')) {
          const r = targetRange(e.scheme)!
          expect(r.min, e.id).toBeGreaterThan(0)
          expect(r.max, e.id).toBeGreaterThanOrEqual(r.min)
        }
        if (e.unilateral) expect(e.scheme, e.id).toMatch(/\/ (arm|leg)$/)
      }
  })
})

describe('swapping', () => {
  const press = plan('d1_1')
  const smith = 'd1_1__smith_incline_press'

  it('uses today’s choice first, then the weekly one, on every day the lift is in', () => {
    const d = data()
    expect(active(press, undefined, d.settings)).toBe(press)
    const today = session('2026-12-21', 'day1', {}, { swaps: { d1_1: 'incline_db_press' } })
    expect(active(press, today, d.settings).name).toBe('Incline Dumbbell Press')
    d.settings.swaps = { incline_press: 'smith_incline_press' }
    expect(active(press, undefined, d.settings).id).toBe(smith)
    expect(active(plan('d4_3'), undefined, d.settings).id).toBe('d4_3__smith_incline_press')
    expect(active(press, today, d.settings).anim).toBe('incline_db_press')
    expect(chosen(press, session('2026-12-21', 'day1', {}, { swaps: { d1_1: PLAN } }), d.settings)).toBeNull()
  })

  it('keeps weights, records and suggestions of the original and the stand-in apart', () => {
    const d = data(
      session('2026-12-14', 'day1', { d1_1: [set(60, 12), set(60, 12), set(60, 12)] }),
      session('2026-12-21', 'day1', { [smith]: [set(40, 10), set(40, 10), set(40, 10)] }),
      session('2026-12-24', 'day4', { 'd4_3__smith_incline_press': [set(45, 10), set(45, 10)] }),
    )
    expect(history(d, 'incline_press')).toHaveLength(1)
    // the same stand-in on Push and Upper shares its history, like the plan's own lifts do
    expect(history(d, 'smith_incline_press')).toHaveLength(2)
    expect(lastTime(d, 'incline_press', '2026-12-28')!.sets[0].w).toBe(60)
    expect(suggest(exerciseById(smith)!, lastTime(d, 'smith_incline_press', '2026-12-28')).sets[0]).toEqual({ w: 45, r: 11 })
    const prs = records(d)
    expect(prs.has('2026-12-21')).toBe(false)
    expect([...prs.get('2026-12-24')!]).toEqual(['smith_incline_press'])
  })

  it('counts sets done with either version toward the same exercise', () => {
    const s = fullPush()
    expect(isCleared(s)).toBe(true)
    // bench got taken after one set: two more on the Smith machine
    s.sets.d1_1 = [set(40, 10), set(null, null, false), set(null, null, false)]
    expect(isCleared(s)).toBe(false)
    s.sets[smith] = [set(35, 10), set(35, 9)]
    expect(slotDone(s, 'd1_1')).toHaveLength(3)
    expect(isCleared(s)).toBe(true)
    expect(setsOf({ ...s, sets: { d1_1: s.sets.d1_1 } }, smith)).toHaveLength(2)
  })

  it('gives a swapped day the same XP and streak as the plan', () => {
    const own = data(fullPush())
    const swappedDay = fullPush()
    const { d1_1, ...rest } = swappedDay.sets
    const alt = data({ ...swappedDay, sets: { ...rest, [smith]: d1_1 }, swaps: { d1_1: 'smith_incline_press' } })
    expect(totalXp(alt)).toBe(totalXp(own))
    expect(streak(alt, '2026-12-21')).toBe(1)
  })

  it('survives a backup round trip, and drops choices that do not exist', () => {
    const d = data(session('2026-12-21', 'day1', { [smith]: [set(40, 10)] }, { swaps: { d1_1: 'smith_incline_press' } }))
    d.settings.swaps = { incline_press: 'smith_incline_press' }
    expect(importJson(exportJson(d))).toEqual(d)
    const bad = validate({
      v: 1,
      sessions: { '2026-12-21': { day: 'day1', sets: {}, swaps: { d1_1: 'nope', d9_9: 'push_up', d1_2: 5, constructor: 'push_up', d1_3: 'toString' } } },
      settings: { swaps: { incline_press: '__proto__', nothing: 'push_up' } },
    })
    expect(bad.sessions['2026-12-21']).toEqual(session('2026-12-21', 'day1'))
    expect(bad.settings.swaps).toEqual({})
  })

  it('reads data saved before swaps existed without changing it', () => {
    const old = JSON.parse(exportJson(data(fullPush())))
    delete old.settings.swaps
    const d = importJson(JSON.stringify(old))
    expect(d.sessions['2026-12-21']).toEqual(fullPush())
    expect(d.settings.swaps).toEqual({})
  })

  it('does not read odd ids as exercises', () => {
    for (const id of ['d1_1__', 'd1_1__nope', '__push_up', 'x__push_up', 'constructor', 'd1_1__constructor']) expect(exerciseById(id), id).toBeUndefined()
  })

  it('talks about reps or seconds, not weight, when there is no weight', () => {
    expect(suggest(exerciseById('d1_2__push_up')!, null).tip).toBe('First time: aim for 10–20 reps with clean form.')
    expect(suggest(plan('d5_6'), null).tip).toBe('First time: aim for 30–45 seconds with clean form.')
    expect(suggest(exerciseById(smith)!, null).tip).toContain('pick a weight')
  })

  it('starts + from a sensible weight', () => {
    expect(startWeight('smith_flat_press')).toBe(20)
    expect(startWeight('cable_lateral_raise')).toBe(2.5)
    expect(startWeight('flat_press')).toBe(20)
  })
})
