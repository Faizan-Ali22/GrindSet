// Renders every screen and every exercise once (to HTML, no browser) so a crash in any of them fails the build.
import { beforeAll, describe, expect, it } from 'vitest'
import { renderToString } from 'react-dom/server'
import { LazyMotion, domMax } from 'framer-motion'
import type { ReactNode } from 'react'
import { DAYS } from '../data/plan'
import { DataProvider } from '../lib/store'
import { TimerProvider } from '../lib/timer'
import { ToastProvider } from '../lib/toasts'
import { Today, dayList } from '../views/Today'
import { Week } from '../views/Week'
import { Progress } from '../views/Progress'
import { Settings } from '../views/Settings'
import { ExerciseSheet } from '../components/ExerciseSheet'
import { BackupNudge } from '../components/Notices'
import { data, fullPush, session, set } from './fixtures'

beforeAll(() => {
  const mem = () => {
    const m = new Map<string, string>()
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
  }
  Object.assign(globalThis, {
    localStorage: mem(),
    sessionStorage: mem(),
    document: { createElement: () => ({ getContext: () => null }) },
  })
})

const d = data(
  session('2026-12-14', 'day1', { d1_1: [set(37.5, 12), set(37.5, 12), set(37.5, 12)] }),
  { ...fullPush('2026-12-21'), warmup: true },
  session('2026-12-19', 'rest', { rest_1: [set(null, 9000)] }),
)
d.weights = [
  { date: '2026-12-01', kg: 84 },
  { date: '2026-12-21', kg: 82.6 },
]

const wrap = (node: ReactNode) =>
  renderToString(
    <LazyMotion features={domMax}>
      <ToastProvider>
        <DataProvider initial={d}>
          <TimerProvider sound haptics>
            {node}
          </TimerProvider>
        </DataProvider>
      </ToastProvider>
    </LazyMotion>,
  )

describe('screens render', () => {
  it('Today, on a logged day and an empty one', () => {
    expect(wrap(<Today date="2026-12-21" onOpen={() => {}} />)).toContain('CLEARED')
    expect(wrap(<Today date="2026-12-23" onOpen={() => {}} />)).toContain('Legs day')
    expect(wrap(<Today date="2026-12-26" onOpen={() => {}} />)).toContain('Rest day')
  })

  it('the backup reminder once there are workouts and no backup', () => {
    expect(wrap(<BackupNudge />)).toContain('Save a backup file')
  })

  it('Week, Progress and Settings', () => {
    expect(wrap(<Week onTrain={() => {}} />)).toContain('Every session')
    expect(wrap(<Progress />)).toContain('82.6')
    expect(wrap(<Settings />)).toContain('Weaker side')
  })

  it('every exercise of every day', () => {
    for (const day of DAYS) {
      const list = dayList(day)
      list.forEach((e, i) => {
        const html = wrap(<ExerciseSheet list={list} index={i} date="2026-12-21" onIndex={() => {}} onClose={() => {}} />)
        expect(html, e.name).toContain(e.cues[0].slice(0, 20).replace(/&/g, '&amp;').replace(/'/g, '&#x27;'))
      })
    }
  })

  it('suggests 2.5 kg more on incline press after a full set at the top of the range', () => {
    const list = dayList(DAYS[0])
    const html = wrap(<ExerciseSheet list={list} index={1} date="2026-12-21" onIndex={() => {}} onClose={() => {}} />)
    expect(html).toContain('Add 2.5 kg today')
  })
})
