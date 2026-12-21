import { describe, expect, it } from 'vitest'
import { backupDue } from './backup'
import { data, session, set } from '../test/fixtures'

const three = () => data(...['2026-12-14', '2026-12-15', '2026-12-16'].map((d) => session(d, 'day1', { d1_1: [set(40, 10)] })))

describe('backup reminder', () => {
  it('waits until there are three workouts worth keeping', () => {
    expect(backupDue(data(session('2026-12-14', 'day1', { d1_1: [set(40, 10)] })), '2026-12-21')).toBe(false)
    expect(backupDue(three(), '2026-12-21')).toBe(true)
  })

  it('stays quiet for two weeks after a backup', () => {
    const d = three()
    d.settings.lastBackup = '2026-12-10'
    expect(backupDue(d, '2026-12-23')).toBe(false)
    expect(backupDue(d, '2026-12-24')).toBe(true)
  })
})
