import { CalendarDays, Dumbbell, Settings2, TrendingUp } from 'lucide-react'
import { cx } from './ui'

export type Tab = 'today' | 'week' | 'progress' | 'settings'
const TABS: { id: Tab; label: string; Icon: typeof Dumbbell }[] = [
  { id: 'today', label: 'Today', Icon: Dumbbell },
  { id: 'week', label: 'Week', Icon: CalendarDays },
  { id: 'progress', label: 'Progress', Icon: TrendingUp },
  { id: 'settings', label: 'Settings', Icon: Settings2 },
]

export function Dock({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  return (
    <nav className="bar bar-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md" aria-label="Main">
      <div className="mx-auto flex max-w-xl">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={cx('relative flex h-16 flex-1 flex-col items-center justify-center gap-1 transition', tab === id ? 'text-volt' : 'text-muted hover:text-ink')}
          >
            {tab === id && <span className="absolute top-0 h-[2px] w-10 bg-volt" />}
            <Icon size={21} strokeWidth={tab === id ? 2.4 : 1.8} />
            <span className="font-mono text-[11px] font-semibold tracking-[0.08em] uppercase">{label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
