import { describe, expect, it } from 'vitest'
import { data, fullPush, session, set } from '../test/fixtures'
import { EXERCISES } from './schedule'
import { isCleared, lastTime, levelOf, records, sessionXp, streak, suggest, tierOf, totalXp, weekStatus, weightTrend, XP } from './progress'

describe('XP and levels', () => {
  it('counts sets, bookends and clearing the day', () => {
    const s = { ...fullPush(), warmup: true, finisher: true }
    expect(isCleared(s)).toBe(true)
    expect(sessionXp(s)).toBe(17 * XP.set + XP.warmup + XP.finisher + XP.clear)
  })

  it("doesn't clear a day while a required exercise is short of its minimum sets", () => {
    const s = fullPush()
    s.sets.d1_7 = [set(12, 12)]
    expect(isCleared(s)).toBe(false)
  })

  it("doesn't need the optional pec fly to clear Push", () => {
    expect(fullPush().sets.d1_5).toBeUndefined()
    expect(isCleared(fullPush())).toBe(true)
  })

  it('ignores sets that are filled in but not ticked', () => {
    expect(sessionXp(session('2026-12-21', 'day1', { d1_1: [set(40, 10, false)] }))).toBe(0)
  })

  it('needs 100 more XP for each level', () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, span: 100 })
    expect(levelOf(99).level).toBe(1)
    expect(levelOf(100)).toEqual({ level: 2, into: 0, span: 200 })
    expect(levelOf(300).level).toBe(3)
    expect(levelOf(4500).level).toBe(10)
    expect(tierOf(1)).toBe('Rookie')
    expect(tierOf(10)).toBe('Steel')
    expect(tierOf(40)).toBe('Apex')
  })
})

describe('records', () => {
  it('marks a lift as a record only when it beats an earlier session', () => {
    const d = data(
      session('2026-12-14', 'day1', { d1_1: [set(40, 10)] }),
      session('2026-12-17', 'day4', { d4_3: [set(40, 10)] }),
      session('2026-12-21', 'day1', { d1_1: [set(42.5, 10)] }),
    )
    const r = records(d)
    expect(r.get('2026-12-14')).toBeUndefined()
    expect(r.get('2026-12-17')).toBeUndefined()
    // incline press on Push and on Upper is the same lift
    expect([...r.get('2026-12-21')!]).toEqual(['incline_press'])
    expect(totalXp(d)).toBe(3 * XP.set + XP.record)
  })
})

describe('streak', () => {
  const trainedOn = (...dates: string[]) => data(...dates.map((d) => session(d, 'day1', { d1_1: [set(40, 10)] })))

  it('counts training days in a row and skips the weekend', () => {
    // Thu 17, Fri 18, (weekend), Mon 21
    expect(streak(trainedOn('2026-12-17', '2026-12-18', '2026-12-21'), '2026-12-21')).toBe(3)
  })

  it("doesn't break before today's workout is logged", () => {
    expect(streak(trainedOn('2026-12-17', '2026-12-18'), '2026-12-21')).toBe(2)
  })

  it('breaks on a missed weekday', () => {
    expect(streak(trainedOn('2026-12-16', '2026-12-18'), '2026-12-18')).toBe(1)
  })

  it('skips the rest days of the chosen week', () => {
    // Push on Wednesday: Sat 19, Sun 20 trained, Mon 21 and Tue 22 rest, Wed 23 trained
    const d = trainedOn('2026-12-19', '2026-12-20', '2026-12-23')
    d.settings.startDay = 3
    expect(streak(d, '2026-12-23')).toBe(3)
  })

  it('counts a workout logged on a rest day', () => {
    expect(streak(trainedOn('2026-12-18', '2026-12-19', '2026-12-21'), '2026-12-21')).toBe(3)
  })
})

describe('week', () => {
  it('shows each day of the week with how it went', () => {
    const w = weekStatus(data(fullPush('2026-12-21'), session('2026-12-22', 'day2', { d2_1: [set(50, 10)] })), '2026-12-23')
    expect(w.map((d) => d.status)).toEqual(['cleared', 'partial', 'today', 'upcoming', 'upcoming', 'rest', 'rest'])
  })

  it('names the workout that was done, not the planned one', () => {
    // Push on the Wednesday that is planned as Legs, and on the Saturday that is planned as rest
    const w = weekStatus(data(session('2026-12-23', 'day1', { d1_1: [set(40, 10)] }), fullPush('2026-12-26')), '2026-12-27')
    expect(w.map((d) => d.label)).toEqual(['Push', 'Pull', 'Push', 'Upper', 'Lower', 'Push', 'Rest'])
    expect(w.map((d) => d.status)).toEqual(['missed', 'missed', 'partial', 'missed', 'missed', 'cleared', 'today'])
  })

  it('names the workout picked for today, and keeps the plan for a past day where nothing was logged', () => {
    const w = weekStatus(data(session('2026-12-22', 'day1'), session('2026-12-23', 'day1')), '2026-12-23')
    expect(w[1]).toMatchObject({ label: 'Pull', status: 'missed' })
    expect(w[2]).toMatchObject({ label: 'Push', status: 'today' })
  })

  it('starts the week on the chosen Push day', () => {
    const d = data(session('2026-12-23', 'day1', { d1_1: [set(40, 10)] }))
    d.settings.startDay = 3
    const w = weekStatus(d, '2026-12-24')
    expect(w[0].date).toBe('2026-12-23')
    expect(w.map((x) => x.label)).toEqual(['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Rest', 'Rest'])
    expect(w.map((x) => x.status).slice(0, 3)).toEqual(['partial', 'today', 'upcoming'])
  })
})

describe('progressive overload', () => {
  const incline = EXERCISES.d1_1
  it('adds 2.5 kg once every set reached the top of the range', () => {
    const s = suggest(incline, { date: '2026-12-14', sets: [set(40, 12), set(40, 12), set(40, 12)] })
    expect(s.sets).toEqual([{ w: 42.5, r: 8 }, { w: 42.5, r: 8 }, { w: 42.5, r: 8 }])
    expect(s.tip).toMatch(/Add 2.5 kg/)
  })

  it('keeps the weight and asks for one more rep otherwise', () => {
    const s = suggest(incline, { date: '2026-12-14', sets: [set(40, 12), set(40, 10), set(40, 9)] })
    expect(s.sets).toEqual([{ w: 40, r: 12 }, { w: 40, r: 11 }, { w: 40, r: 10 }])
  })

  it('adds 5 seconds to a plank hold', () => {
    const s = suggest(EXERCISES.d5_6, { date: '2026-12-18', sets: [set(null, 30), set(null, 35), set(null, 30)] })
    expect(s.sets.map((x) => x.r)).toEqual([35, 40, 35])
  })

  it('suggests the bottom of the range the first time', () => {
    expect(suggest(incline, null).sets[0]).toEqual({ w: null, r: 8 })
  })

  it('finds the last time across days that share a lift', () => {
    const d = data(session('2026-12-17', 'day4', { d4_3: [set(37.5, 12)] }), session('2026-12-21', 'day1', { d1_1: [set(40, 9)] }))
    expect(lastTime(d, 'incline_press', '2026-12-21')).toEqual({ date: '2026-12-17', sets: [set(37.5, 12)] })
  })
})

describe('body weight', () => {
  it('shows the change over the last four weeks', () => {
    const d = data()
    d.weights = [
      { date: '2026-11-01', kg: 90 },
      { date: '2026-11-25', kg: 88.4 },
      { date: '2026-12-21', kg: 86.9 },
    ]
    expect(weightTrend(d, 28, '2026-12-21')).toEqual({ now: 86.9, change: -1.5 })
  })
})

describe('set suggestions while logging', () => {
  it('carries a weight entered on set 1 down to the sets after it', async () => {
    const { ghostsFor } = await import('./progress')
    const plan = [{ w: null, r: 8 }, { w: null, r: 8 }, { w: null, r: 8 }]
    expect(ghostsFor([set(40, null, false), set(null, null, false), set(null, null, false)], plan)).toEqual([
      { w: null, r: 8 },
      { w: 40, r: 8 },
      { w: 40, r: 8 },
    ])
  })

  it('keeps the suggested reps per set, and a changed weight wins over the suggested one', async () => {
    const { ghostsFor } = await import('./progress')
    const plan = [{ w: 42.5, r: 12 }, { w: 42.5, r: 11 }, { w: 42.5, r: 10 }]
    expect(ghostsFor([set(40, 12, true), set(null, null, false), set(null, null, false)], plan).slice(1)).toEqual([
      { w: 40, r: 11 },
      { w: 40, r: 10 },
    ])
  })

  it('starts an empty barbell at 20 kg and a lateral raise at 5 kg', async () => {
    const { startWeight } = await import('./progress')
    expect(startWeight('incline_press')).toBe(20)
    expect(startWeight('lateral_raise')).toBe(5)
  })
})

describe('body weight with one weigh-in', () => {
  it('has no change to show until there are two weigh-ins', () => {
    const d = data()
    d.weights = [{ date: '2026-12-21', kg: 83.4 }]
    expect(weightTrend(d, 28, '2026-12-21')).toEqual({ now: 83.4, change: null })
  })
})
