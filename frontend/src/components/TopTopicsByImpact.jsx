export default function TopTopicsByImpact({ decisions = [], limit = 4 }) {
  const ranked = [...decisions]
    .filter((d) => typeof d.scores?.impact === 'number')
    .sort((a, b) => b.scores.impact - a.scores.impact)
    .slice(0, limit)

  const maxImpact = ranked.length ? ranked[0].scores.impact : 1

  return (
    <div className="panel rounded-xl p-4 flex flex-col gap-3">
      <div>
        <h3 className="font-display text-sm font-semibold text-ink-100">Top Topics by Impact</h3>
        <p className="text-[11px] text-ink-500 mt-0.5">Highest impact discovered topics</p>
      </div>

      {ranked.length === 0 ? (
        <p className="text-sm text-ink-500 text-center py-8">Not enough data yet.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {ranked.map((d, i) => {
            const pct = Math.round(d.scores.impact * 100)
            const width = Math.max(8, Math.round((d.scores.impact / maxImpact) * 100))
            return (
              <li key={d.id} className="flex items-center gap-3">
                <span className="font-mono text-xs text-ink-500 w-4 shrink-0">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-200 truncate">{d.topic}</p>
                  <div className="h-1.5 score-track rounded-full overflow-hidden mt-1.5">
                    <div className="score-fill h-full rounded-full text-signal-500" style={{ width: `${width}%` }} />
                  </div>
                </div>
                <span className="font-mono text-xs text-ink-300 tabular-nums w-7 text-right shrink-0">{pct}</span>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
