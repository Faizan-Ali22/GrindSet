import { describe, expect, it } from 'vitest'
import { repAt, REP_SECONDS, TEMPO } from './tempo'

describe('rep tempo', () => {
  it('lowers over 3 seconds, as the plan says', () => {
    expect(TEMPO.lower).toBe(3)
    const start = TEMPO.lift + TEMPO.squeeze
    expect(repAt(start + 0.01).phase).toBe('lower')
    expect(repAt(start + 2.99).phase).toBe('lower')
    expect(repAt(start + 3.01).phase).toBe('pause')
  })

  it('moves from the stretch to the squeeze and back, and repeats', () => {
    expect(repAt(0).pos).toBe(0)
    expect(repAt(TEMPO.lift + 0.1).pos).toBe(1)
    expect(repAt(TEMPO.lift + TEMPO.squeeze + 1.5).pos).toBeCloseTo(0.5, 5)
    expect(repAt(REP_SECONDS + 0.3)).toEqual(repAt(0.3))
  })
})
