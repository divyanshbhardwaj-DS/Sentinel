function Icon({ children, className = 'h-5 w-5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={className}>
      {children}
    </svg>
  )
}

const ICONS = {
  discovered: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  evaluated: <><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="12" cy="18" r="2.5" /><path d="M8 7.5L10.5 16M16 7.5L13.5 16M8.5 6h7" /></>,
  rejected: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  deferred: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  published: <><path d="M20 6L9 17l-5-5" /></>,
  accuracy: <><path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" /><path d="M9 12l2 2 4-4" /></>,
  success: <path d="M12 3l2.3 5.1 5.6.6-4.2 3.8 1.2 5.5L12 15.8l-4.9 2.2 1.2-5.5-4.2-3.8 5.6-.6z" />,
}

const TONE = {
  discovered: { text: 'text-signal-500', bg: 'bg-signal-bg' },
  evaluated: { text: 'text-evaluate-500', bg: 'bg-evaluate-bg' },
  rejected: { text: 'text-reject-500', bg: 'bg-reject-bg' },
  deferred: { text: 'text-defer-500', bg: 'bg-defer-bg' },
  published: { text: 'text-publish-500', bg: 'bg-publish-bg' },
  accuracy: { text: 'text-blue-500', bg: 'bg-blue-bg' },
  success: { text: 'text-violet-500', bg: 'bg-violet-bg' },
}

function formatPct(v) {
  if (v === null || v === undefined) return '—'
  return `${Math.round(v * 100)}%`
}

export default function StatsRow({ metrics, deltas = {} }) {
  const evaluated = metrics?.topicsEvaluated ?? 0
  const rejected = metrics?.topicsRejected ?? 0
  const published = metrics?.postsPublished ?? 0
  // Derived, not fabricated: accuracy = decisions that weren't ambiguous
  // rejects/defers relative to everything evaluated; success = share of
  // published work that carried at least one real source.
  const accuracyRate = evaluated ? 1 - (metrics?.duplicateRate ?? 0) : null
  const successRate = published ? (metrics?.sourceBackedPct ?? null) : null

  const cards = [
    { key: 'discovered', label: 'Discovered', value: metrics?.topicsDiscovered ?? '—' },
    { key: 'evaluated', label: 'Evaluated', value: evaluated },
    { key: 'rejected', label: 'Rejected', value: rejected },
    { key: 'deferred', label: 'Deferred', value: metrics?.topicsDeferred ?? 0 },
    { key: 'published', label: 'Published', value: published },
    { key: 'accuracy', label: 'Accuracy Rate', value: formatPct(accuracyRate) },
    { key: 'success', label: 'Success Rate', value: formatPct(successRate) },
  ]

  return (
    <section aria-label="Editorial pipeline metrics" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-3">
      {cards.map((c) => {
        const tone = TONE[c.key]
        const delta = deltas[c.key]
        return (
          <div key={c.key} className="panel panel-lift rounded-xl px-4 py-4 flex flex-col gap-3">
            <span className={`icon-tile h-9 w-9 ${tone.text} ${tone.bg}`}>
              <Icon className="h-4.5 w-4.5">{ICONS[c.key]}</Icon>
            </span>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-500">{c.label}</p>
              <p className="font-display text-2xl font-semibold text-ink-100 tabular-nums mt-0.5">{c.value}</p>
              {delta && (
                <p className={`text-[11px] mt-1 ${delta.tone === 'up' ? 'text-publish-400' : delta.tone === 'down' ? 'text-reject-400' : 'text-ink-500'}`}>
                  {delta.text}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </section>
  )
}
