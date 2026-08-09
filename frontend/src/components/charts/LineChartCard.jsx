// Minimal, dependency-free line chart (no recharts install available in
// this sandbox — network-restricted). Renders two series on one axis.
export default function LineChartCard({ title, subtitle, series, height = 160 }) {
  const width = 480
  const pad = 8
  const allValues = series.flatMap((s) => s.points)
  const max = Math.max(1, ...allValues)
  const min = Math.min(0, ...allValues)
  const range = max - min || 1

  const toPath = (points) => {
    if (points.length < 2) return ''
    const stepX = (width - pad * 2) / (points.length - 1)
    return points
      .map((v, i) => {
        const x = pad + i * stepX
        const y = height - pad - ((v - min) / range) * (height - pad * 2)
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')
  }

  return (
    <div className="panel rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-ink-100">{title}</h3>
          {subtitle && <p className="text-[11px] text-ink-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3">
          {series.map((s) => (
            <span key={s.label} className="flex items-center gap-1.5 text-[11px] text-ink-400">
              <span className="h-1.5 w-3 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {allValues.length === 0 ? (
        <p className="text-sm text-ink-500 text-center py-10">Not enough data yet.</p>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none" style={{ height }}>
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={pad} x2={width - pad} y1={height - pad - f * (height - pad * 2)} y2={height - pad - f * (height - pad * 2)}
              stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          ))}
          {series.map((s) => (
            <path key={s.label} d={toPath(s.points)} fill="none" stroke={s.color} strokeWidth="2.25"
              strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </svg>
      )}
    </div>
  )
}
