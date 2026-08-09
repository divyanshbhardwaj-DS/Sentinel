export default function DonutChartCard({ title, subtitle, segments }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  const radius = 46
  const stroke = 16
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div className="panel rounded-xl p-4 flex flex-col gap-3">
      <div>
        <h3 className="font-display text-sm font-semibold text-ink-100">{title}</h3>
        {subtitle && <p className="text-[11px] text-ink-500 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-5 flex-wrap">
        <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0 -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke} />
          {total > 0 && segments.map((s) => {
            const frac = s.value / total
            const dash = frac * circumference
            const circle = (
              <circle
                key={s.label}
                cx="60" cy="60" r={radius} fill="none"
                stroke={s.color} strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            )
            offset += dash
            return circle
          })}
        </svg>

        <ul className="flex flex-col gap-2 min-w-0">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-xs">
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
              <span className="text-ink-300">{s.label}</span>
              <span className="text-ink-500 tabular-nums">
                {s.value} {total > 0 && <>({Math.round((s.value / total) * 1000) / 10}%)</>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
