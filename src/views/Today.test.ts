import { describe, expect, it } from 'vitest'
import { DAYS } from '../data/plan'
import { dayList, pickNext, type ItemState } from './Today'

const push = dayList(DAYS[0])
const states = (map: Record<string, ItemState>) => (e: { id: string }) => map[e.id] ?? 'none'

describe('Up next', () => {
  it('starts with the warm-up on a fresh day', () => {
    expect(push[pickNext(push, states({}))].id).toBe('daily_warmup')
  })

  it('points at the exercise in progress, even if the warm-up was never ticked', () => {
    expect(push[pickNext(push, states({ d1_1: 'partial' }))].id).toBe('d1_1')
  })

  it('moves past an unticked warm-up once lifting has begun', () => {
    expect(push[pickNext(push, states({ d1_1: 'done' }))].id).toBe('d1_2')
  })

  it('is done when everything is', () => {
    expect(pickNext(push, () => 'done')).toBe(-1)
  })
})
