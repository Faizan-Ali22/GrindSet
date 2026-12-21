import { describe, expect, it } from 'vitest'
import { exportJson, importJson, validate } from './io'
import { data, fullPush } from '../test/fixtures'

describe('backups', () => {
  it('round-trips a backup file', () => {
    const d = data(fullPush())
    d.weights = [{ date: '2026-12-21', kg: 82.4 }]
    d.settings.weakerSide = 'left'
    expect(importJson(exportJson(d))).toEqual(d)
  })

  it('refuses a file that is not a GrindSet backup', () => {
    expect(() => importJson('{"hello":1}')).toThrow("isn't a GrindSet backup")
    expect(() => importJson('not json')).toThrow("isn't a GrindSet backup")
  })

  it('drops anything that does not fit, and keeps the rest', () => {
    const d = validate({
      v: 1,
      sessions: {
        '2026-12-21': { day: 'day1', sets: { d1_1: [{ w: 40, r: 10, done: true }, { w: -5, r: 'x', done: 'yes' }], 'bad id!': [] }, warmup: true },
        nope: { day: 'day1' },
        '2026-12-22': { day: 'leg-day' },
      },
      weights: [{ date: '2026-12-21', kg: 82 }, { date: 'x', kg: 80 }, { date: '2026-12-20', kg: 3 }],
      settings: { sound: false, stage: 'turbo' },
    })
    expect(Object.keys(d.sessions)).toEqual(['2026-12-21'])
    expect(d.sessions['2026-12-21'].sets).toEqual({ d1_1: [{ w: 40, r: 10, done: true }, { w: null, r: null, done: false }] })
    expect(d.weights).toEqual([{ date: '2026-12-21', kg: 82 }])
    expect(d.settings).toMatchObject({ sound: false, stage: 'auto', haptics: true })
  })

  it('keeps a valid Push day and falls back to Monday otherwise', () => {
    expect(validate({ v: 1, settings: { startDay: 3 } }).settings.startDay).toBe(3)
    expect(validate({ v: 1, settings: { startDay: 9 } }).settings.startDay).toBe(1)
    expect(validate({ v: 1, settings: {} }).settings.startDay).toBe(1)
  })

  it('keeps a known theme and falls back to Volt otherwise', () => {
    expect(validate({ v: 1, settings: { theme: 'oxblood' } }).settings.theme).toBe('oxblood')
    expect(validate({ v: 1, settings: { theme: 'neon' } }).settings.theme).toBe('volt')
  })

  it('starts blank from anything else', () => {
    expect(validate(null).sessions).toEqual({})
    expect(validate({ v: 2 }).sessions).toEqual({})
  })
})
