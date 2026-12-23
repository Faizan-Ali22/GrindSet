import { afterEach, describe, expect, it, vi } from 'vitest'
import { backupDue, downloadBackup } from './backup'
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

describe('backup in the Android app', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('writes the file and opens the share sheet', async () => {
    const nativePromise = vi.fn().mockResolvedValue({ uri: 'file:///cache/b.json' })
    vi.stubGlobal('Capacitor', { nativePromise })
    expect(await downloadBackup(three(), '2026-12-21')).toBe(true)
    expect(nativePromise.mock.calls[0].slice(0, 2)).toEqual(['Filesystem', 'writeFile'])
    expect(nativePromise.mock.calls[0][2].path).toBe('grindset-data-2026-12-21.json')
    expect(nativePromise.mock.calls[1]).toEqual(['Share', 'share', { title: 'grindset-data-2026-12-21.json', files: ['file:///cache/b.json'] }])
  })

  it('does not count as a backup when the share sheet is closed', async () => {
    vi.stubGlobal('Capacitor', { nativePromise: vi.fn().mockResolvedValueOnce({ uri: 'x' }).mockRejectedValueOnce(new Error('Share canceled')) })
    expect(await downloadBackup(three(), '2026-12-21')).toBe(false)
  })
})
