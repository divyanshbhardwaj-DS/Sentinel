const SYSTEMS = [
  { key: 'discovery', label: 'Discovery Engine', icon: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></> },
  { key: 'evaluation', label: 'Evaluation Engine', icon: <><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></> },
  { key: 'memory', label: 'Memory System', icon: <><path d="M12 2a5 5 0 015 5v1a4 4 0 010 8v1a5 5 0 01-10 0v-1a4 4 0 010-8V7a5 5 0 015-5z" /></> },
  { key: 'analytics', label: 'Analytics Engine', icon: <><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></> },
]

export default function SystemHealth({ online = true }) {
  return (
    <div className="panel rounded-xl p-4 flex flex-col gap-3">
      <div>
        <h3 className="font-display text-sm font-semibold text-ink-100">System Health</h3>
        <p className="text-[11px] text-ink-500 mt-0.5">AI systems operational status</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {SYSTEMS.map((s) => (
          <div key={s.key} className="rounded-lg border border-ink-700/70 bg-black/15 px-3 py-2.5 flex items-center gap-2.5">
            <span className={`icon-tile h-8 w-8 shrink-0 ${online ? 'text-publish-500 bg-publish-bg' : 'text-ink-500 bg-ink-800'}`}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                {s.icon}
              </svg>
            </span>
            <div className="min-w-0">
              <p className="text-xs text-ink-200 truncate">{s.label}</p>
              <p className={`text-[11px] ${online ? 'text-publish-400' : 'text-ink-500'}`}>{online ? 'Operational' : 'Paused'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
