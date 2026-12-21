import { describe, expect, it } from 'vitest'
import { parseTyped } from './ui'

describe('typing a number', () => {
  it("doesn't jump to the minimum while the first digits are typed", () => {
    // body weight: min 20. "8" is on the way to "83", so nothing is saved yet
    expect(parseTyped('8', 20, 400)).toBeNull()
    expect(parseTyped('83', 20, 400)).toBe(83)
    expect(parseTyped('83.', 20, 400)).toBe(83)
    expect(parseTyped('83.4', 20, 400)).toBe(83.4)
  })

  it('takes a comma as the decimal point, as many Android keyboards type it', () => {
    expect(parseTyped('82,6', 20, 400)).toBe(82.6)
  })

  it('ignores text that is not a number', () => {
    expect(parseTyped('', 0, 500)).toBeNull()
    expect(parseTyped('.', 0, 500)).toBeNull()
    expect(parseTyped('4o', 0, 500)).toBeNull()
  })
})
