function Icon({ children, className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={className}>
      {children}
    </svg>
  )
}

const EVENT_META = {
  discovered: { label: 'Topic Discovered', text: 'text-signal-500', bg: 'bg-signal-bg', icon: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></> },
  evaluating: { label: 'Evaluation', text: 'text-evaluate-500', bg: 'bg-evaluate-bg', icon: <><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></> },
  rejected: { label: 'Reject', text: 'text-reject-500', bg: 'bg-reject-bg', icon: <><circle cx="12" cy="12" r="9" /><path d="M15 9l-6 6M9 9l6 6" /></> },
  accepted: { label: 'Select', text: 'text-blue-500', bg: 'bg-blue-bg', icon: <><circle cx="9" cy="7" r="4" /><path d="M2 21v-2a4 4 0 014-4h6a4 4 0 014 4v2" /><path d="M19 8v6M16 11h6" /></> },
  deferred: { label: 'Defer', text: 'text-defer-500', bg: 'bg-defer-bg', icon: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  published: { label: 'Publish', text: 'text-publish-500', bg: 'bg-publish-bg', icon: <path d="M20 6L9 17l-5-5" /> },
  memory_updated: { label: 'Memory Updated', text: 'text-violet-500', bg: 'bg-violet-bg', icon: <><path d="M12 2a5 5 0 015 5v1a4 4 0 010 8v1a5 5 0 01-10 0v-1a4 4 0 010-8V7a5 5 0 015-5z" /></> },
}

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  return `${hrs}h ago`
}

export default function LiveActivity({ events = [], compact = false, limit }) {
  const sorted = [...events].sort((a, b) => new Date(b.ts) - new Date(a.ts))
  const shown = limit ? sorted.slice(0, limit) : sorted

  return (
    <section aria-label="Live agent activity" className="panel rounded-xl flex flex-col min-h-0">
      <div className="px-4 py-3.5 border-b border-ink-700/70 flex items-center justify-between">
        <div>
          <h2 className="font-display text-sm font-semibold text-ink-100">Live Activity</h2>
          <p className="text-[11px] text-ink-500 mt-0.5">Real-time editorial feed</p>
        </div>
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-publish-500 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-publish-500" />
        </span>
      </div>

      <ol className={`overflow-y-auto ${compact ? 'max-h-[420px]' : 'max-h-[640px]'} divide-y divide-ink-800/80`}>
        {shown.map((ev) => {
          const meta = EVENT_META[ev.type] ?? { label: ev.type, text: 'text-ink-400', bg: 'bg-ink-800', icon: <circle cx="12" cy="12" r="8" /> }
          return (
            <li key={ev.id} className="px-4 py-3 flex items-start gap-3 hover:bg-white/[0.02] transition-colors">
              <span className={`icon-tile h-8 w-8 shrink-0 ${meta.text} ${meta.bg}`}>
                <Icon className="h-3.5 w-3.5">{meta.icon}</Icon>
              </span>
              <div className="min-w-0 flex-1">
                <p className={`font-mono text-[10px] uppercase tracking-wide ${meta.text}`}>{meta.label}</p>
                <p className="text-sm text-ink-200 truncate">{ev.topic}</p>
              </div>
              <span className="font-mono text-[10px] text-ink-500 shrink-0 whitespace-nowrap pt-0.5">{timeAgo(ev.ts)}</span>
            </li>
          )
        })}
        {shown.length === 0 && (
          <li className="px-4 py-6 text-sm text-ink-500 text-center">No activity yet.</li>
        )}
      </ol>
    </section>
  )
}
