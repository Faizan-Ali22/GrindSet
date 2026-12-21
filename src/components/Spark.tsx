/** a small line chart: values in order, oldest first; the last point is marked */
export function Spark({ values, height = 56, label, from, to, unit = '' }: { values: number[]; height?: number; label: string; from?: string; to?: string; unit?: string }) {
  if (values.length < 2) return <p className="text-[13px] text-faint">Log it twice to see a trend.</p>
  const w = 300
  const lo = Math.min(...values), hi = Math.max(...values)
  const pad = (hi - lo || 1) * 0.15
  const y = (v: number) => height - 6 - ((v - lo + pad) / (hi - lo + pad * 2)) * (height - 12)
  const x = (i: number) => 6 + (i / (values.length - 1)) * (w - 12)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const last = values.length - 1
  const fmt = (v: number) => `${Math.round(v * 10) / 10}${unit}`
  return (
    <figure className="m-0">
    <div className="flex gap-2">
    <div className="flex flex-col justify-between py-0.5 text-right font-mono text-[11px] text-faint tnum" aria-hidden>
      <span>{fmt(hi)}</span>
      <span>{fmt(lo)}</span>
    </div>
    <svg viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" className="min-w-0 flex-1" style={{ height }} role="img" aria-label={label}>
      <path d={`${d}L${x(last)},${height}L${x(0)},${height}Z`} fill="var(--color-volt-tint)" />
      <path d={d} fill="none" stroke="var(--color-volt)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(last)} cy={y(values[last])} r="4" fill="var(--color-volt)" />
    </svg>
    </div>
    {(from || to) && (
      <figcaption className="mt-1 flex justify-between pl-8 font-mono text-[11px] text-faint" aria-hidden>
        <span>{from}</span>
        <span>{to}</span>
      </figcaption>
    )}
    </figure>
  )
}
