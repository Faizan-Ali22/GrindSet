// Renders every screen and every exercise once (to HTML, no browser) so a crash in any of them fails the build.
import { beforeAll, describe, expect, it, vi } from 'vitest'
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
import { altsFor, swapped } from '../lib/swaps'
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

const wrap = (node: ReactNode, use = d) =>
  renderToString(
    <LazyMotion features={domMax}>
      <ToastProvider>
        <DataProvider initial={use}>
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

  it('Week lists a swap kept for every week in place of the original, on the day it belongs to', () => {
    vi.useFakeTimers({ now: new Date('2026-12-21T12:00:00') })
    try {
      const week = (use = d) => wrap(<Week onTrain={() => {}} />, use)
      expect(week()).not.toContain('Instead of')
      const html = week({ ...d, settings: { ...d.settings, swaps: { incline_press: 'smith_incline_press' } } })
      expect(html).toContain('Smith Machine Incline Press')
      expect(html.replace(/<!-- -->/g, '')).toContain('Instead of Incline Press')
    } finally {
      vi.useRealTimers()
    }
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

  it('every alternative of every exercise, with what it replaces', () => {
    for (const day of DAYS) {
      const list = dayList(day)
      list.forEach((slot, i) => {
        for (const a of altsFor(slot)) {
          const picked = { ...d, settings: { ...d.settings, swaps: { [slot.anim]: a.key } } }
          const html = wrap(<ExerciseSheet list={list} index={i} date="2026-12-28" onIndex={() => {}} onClose={() => {}} />, picked)
          expect(html, a.key).toContain(swapped(slot, a.key).name)
          expect(html, a.key).toContain('Instead of')
          expect(html, a.key).toContain('Every week')
        }
      })
    }
  })

  it('shows the way to the alternatives on every exercise', () => {
    for (const day of DAYS)
      dayList(day).forEach((_, i, list) => expect(wrap(<ExerciseSheet list={list} index={i} date="2026-12-28" onIndex={() => {}} onClose={() => {}} />)).toContain('do this one?'))
  })

  it('logged stand-ins on the Progress screen', () => {
    const used = data(session('2026-12-21', 'day1', { d1_1__smith_incline_press: [set(40, 10)] }))
    expect(wrap(<Progress />, used)).toContain('Smith Machine Incline Press')
  })

  it('suggests 2.5 kg more on incline press after a full set at the top of the range', () => {
    const list = dayList(DAYS[0])
    const html = wrap(<ExerciseSheet list={list} index={1} date="2026-12-21" onIndex={() => {}} onClose={() => {}} />)
    expect(html).toContain('Add 2.5 kg today')
  })
})
