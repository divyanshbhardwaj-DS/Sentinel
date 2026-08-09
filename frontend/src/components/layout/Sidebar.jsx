function Icon({ children, className = 'h-4.5 w-4.5' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={className}>
      {children}
    </svg>
  )
}

const NAV_ICONS = {
  overview: <><path d="M3 12l9-9 9 9" /><path d="M5 10v10a1 1 0 001 1h3v-6h6v6h3a1 1 0 001-1V10" /></>,
  decisions: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 9h10M7 13h6" /></>,
  activity: <path d="M3 12h4l2 7 4-14 2 7h6" />,
  analytics: <><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></>,
  discoveries: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  evaluations: <><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" /></>,
  published: <><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /><path d="M2 2l7.586 7.586" /><circle cx="11" cy="11" r="2" /></>,
  rejected: <><circle cx="12" cy="12" r="9" /><path d="M15 9l-6 6M9 9l6 6" /></>,
  deferred: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></>,
}

export const NAV_ITEMS = [
  { key: 'overview', label: 'Overview' },
  { key: 'decisions', label: 'Decision Room' },
  { key: 'activity', label: 'Live Activity' },
  { key: 'analytics', label: 'Analytics' },
  { key: 'discoveries', label: 'Discoveries' },
  { key: 'evaluations', label: 'Evaluations' },
  { key: 'published', label: 'Published' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'deferred', label: 'Deferred' },
  { key: 'settings', label: 'Settings' },
]

export default function Sidebar({ route, onNavigate, agentStatus = 'AUTONOMOUS', open, onClose }) {
  const isOnline = agentStatus === 'AUTONOMOUS'

  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 z-40 h-screen w-64 shrink-0 flex flex-col panel border-r border-ink-700/80
          transition-transform duration-200 lg:translate-x-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-ink-700/70">
          <span className="icon-tile h-8 w-8 text-signal-500 bg-signal-bg">
            <Icon className="h-4.5 w-4.5"><path d="M12 3l2.5 5.5L20 10l-4.5 3.8L17 20l-5-3.2L7 20l1.5-6.2L4 10l5.5-1.5L12 3z" /></Icon>
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight text-ink-100">Editorial AI</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onNavigate(item.key)}
              className={`nav-item text-left ${route === item.key ? 'active' : ''}`}
            >
              <Icon className="h-4 w-4 shrink-0">{NAV_ICONS[item.key]}</Icon>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="px-3 pb-4">
          <div className="panel rounded-xl px-3.5 py-3 flex items-center gap-2.5">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              {isOnline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-publish-500 opacity-60" />}
              <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${isOnline ? 'bg-publish-500' : 'bg-ink-500'}`} />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium text-ink-100">AI Agent Status</p>
              <p className="text-[11px] text-ink-400 truncate">
                {isOnline ? 'All systems operational' : 'Paused'}
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
