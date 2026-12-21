/** a small line chart: values in order, oldest first; the last point is marked */
export function Spark({ values, height = 56, label }: { values: number[]; height?: number; label: string }) {
  if (values.length < 2) return <p className="text-[13px] text-faint">Log it twice to see a trend.</p>
  const w = 300
  const lo = Math.min(...values), hi = Math.max(...values)
  const pad = (hi - lo || 1) * 0.15
  const y = (v: number) => height - 6 - ((v - lo + pad) / (hi - lo + pad * 2)) * (height - 12)
  const x = (i: number) => 6 + (i / (values.length - 1)) * (w - 12)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const last = values.length - 1
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full" style={{ height }} role="img" aria-label={label}>
      <path d={`${d}L${x(last)},${height}L${x(0)},${height}Z`} fill="rgb(200 240 60 / 0.08)" />
      <path d={d} fill="none" stroke="#c8f03c" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(last)} cy={y(values[last])} r="4" fill="#c8f03c" />
    </svg>
  )
}
