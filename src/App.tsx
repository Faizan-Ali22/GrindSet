import { applyStyle, applyTheme } from './lib/themes'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { DataProvider, useData } from './lib/store'
import { TimerProvider, useRest } from './lib/timer'
import { ToastProvider, useToast } from './lib/toasts'
import { useWakeLock } from './lib/wake'
import { levelOf, streak, totalXp } from './lib/progress'
import { beep, buzz } from './lib/feedback'
import { isoDay } from './lib/dates'
import type { Exercise } from './lib/types'
import { Hud } from './components/Hud'
import { Dock, type Tab } from './components/Dock'
import { RestTimer } from './components/RestTimer'
import { ExerciseSheet } from './components/ExerciseSheet'
import { LevelUp } from './components/LevelUp'
import { ErrorBoundary } from './components/ErrorBoundary'
import { BackupNudge, UpdateBanner } from './components/Notices'
import { Today } from './views/Today'
import { Week } from './views/Week'
import { Progress } from './views/Progress'
import { Settings } from './views/Settings'

const TABS: Tab[] = ['today', 'week', 'progress', 'settings']
const tabFromHash = (): Tab => (TABS.find((t) => `#${t}` === location.hash) ?? 'today')

/** today's date, refreshed when the app comes back after midnight */
function useToday() {
  const [day, setDay] = useState(isoDay)
  useEffect(() => {
    const check = () => setDay(isoDay())
    const id = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return day
}

function Shell() {
  const { data, saved } = useData()
  const toast = useToast()
  const today = useToday()
  const [tab, setTab] = useState<Tab>(tabFromHash)
  const [sheet, setSheet] = useState<{ list: Exercise[]; i: number; key: number } | null>(null)
  const xp = useMemo(() => totalXp(data), [data])
  const dayStreak = useMemo(() => streak(data, today), [data, today])
  const level = levelOf(xp).level
  const [shownLevel, setShownLevel] = useState<number | null>(null)
  const lastLevel = useRef(level)

  useEffect(() => {
    if (level > lastLevel.current) {
      setShownLevel(level)
      if (data.settings.sound) beep('level')
      if (data.settings.haptics) buzz([40, 60, 40, 60, 120])
    }
    lastLevel.current = level
  }, [level, data.settings.sound, data.settings.haptics])

  useEffect(() => {
    if (!saved) toast("Couldn't save on this device. Storage may be full.", 'bad')
  }, [saved, toast])

  useEffect(() => applyTheme(data.settings.theme), [data.settings.theme])
  useEffect(() => applyStyle(data.settings.style), [data.settings.style])

  // only while you're working out: an exercise is open or rest is counting down
  const { rest } = useRest()
  useWakeLock(data.settings.keepAwake && (!!sheet || !!rest))

  // the phone's back button closes an open exercise and moves between tabs
  useEffect(() => {
    const onPop = () => {
      setSheet((s) => (s ? null : s))
      setTab(tabFromHash())
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const go = useCallback((t: Tab) => {
    setTab(t)
    history.replaceState(null, '', t === 'today' ? location.pathname : `#${t}`)
    window.scrollTo({ top: 0 })
  }, [])

  const open = useCallback((list: Exercise[], i: number) => {
    history.pushState({ sheet: true }, '')
    setSheet({ list, i, key: Date.now() })
  }, [])
  const close = useCallback(() => {
    if (history.state?.sheet) history.back()
    else setSheet(null)
  }, [])

  return (
    <>
      <Hud xp={xp} streak={dayStreak} />
      <main className="mx-auto max-w-xl px-4 pt-5 pb-[calc(env(safe-area-inset-bottom)+170px)]">
        <UpdateBanner />
        <ErrorBoundary key={tab}>
          {tab === 'today' && <BackupNudge />}
          {tab === 'today' && <Today date={today} onOpen={open} />}
          {tab === 'week' && <Week onTrain={() => go('today')} />}
          {tab === 'progress' && <Progress />}
          {tab === 'settings' && <Settings />}
        </ErrorBoundary>
      </main>
      <Dock tab={tab} onTab={go} />
      <AnimatePresence>
        {sheet && <ExerciseSheet key={sheet.key} list={sheet.list} index={sheet.i} date={today} onIndex={(i) => setSheet((s) => (s ? { ...s, i } : s))} onClose={close} />}
      </AnimatePresence>
      <RestTimer raised={!!sheet} />
      <AnimatePresence>{shownLevel && <LevelUp key="lv" level={shownLevel} onDone={() => setShownLevel(null)} />}</AnimatePresence>
    </>
  )
}

function WithTimer() {
  const { data } = useData()
  return (
    <TimerProvider sound={data.settings.sound} haptics={data.settings.haptics}>
      <Shell />
    </TimerProvider>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <DataProvider>
        <WithTimer />
      </DataProvider>
    </ToastProvider>
  )
}
