import { Component, type ErrorInfo, type ReactNode } from 'react'

/** if a screen crashes, show what happened and a way back instead of a blank page; the saved log is untouched */
export class ErrorBoundary extends Component<{ children: ReactNode; onReset?: () => void; overlay?: boolean }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack)
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className={(this.props.overlay ? 'fixed inset-0 z-40 bg-bg pt-16 ' : '') + 'mx-auto max-w-xl px-4 py-10'}>
        <p className="label text-bad">Something broke</p>
        <p className="mt-2 text-[15px] text-ink">This screen hit an error. Your workouts are still saved on this phone.</p>
        <p className="mt-2 font-mono text-[12px] break-words text-muted">{this.state.error.message}</p>
        <button
          type="button"
          className="mt-4 h-11 rounded-[5px] bg-volt px-4 font-mono text-[13px] font-semibold text-bg uppercase"
          onClick={() => {
            this.setState({ error: null })
            this.props.onReset?.()
          }}
        >
          Go back
        </button>
      </div>
    )
  }
}
