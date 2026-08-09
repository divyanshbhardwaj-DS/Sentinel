import { useEffect, useRef, useState } from 'react'

function formatTimestamp(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleTimeString()
  } catch {
    return '—'
  }
}

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  return `${Math.floor(mins / 60)}h ago`
}

// Closes a dropdown on outside click / Escape — shared by both menus below.
function useDismiss(open, onClose) {
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    function onDown(e) { if (ref.current && !ref.current.contains(e.target)) onClose() }
    function onKey(e) { if (e.key === 'Escape') onClose() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
  return ref
}

export default function TopBar({ agent, activity = [], unreadCount = 0, onMenuClick, onNavigate }) {
  const status = agent?.status ?? 'AUTONOMOUS'
  const isOnline = status === 'AUTONOMOUS'
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const notifRef = useDismiss(notifOpen, () => setNotifOpen(false))
  const profileRef = useDismiss(profileOpen, () => setProfileOpen(false))

  const recentActivity = [...activity].sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 6)

  return (
    <header className="sticky top-0 z-20 panel border-b border-ink-700/70 px-4 sm:px-6 py-3.5">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Toggle navigation"
            className="lg:hidden h-9 w-9 shrink-0 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 hover:text-ink-100 hover:bg-white/5"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-4.5 w-4.5">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="font-display text-lg sm:text-xl font-semibold tracking-tight text-gradient truncate">
                Autonomous AI Editorial Agent
              </h1>
              <span className="badge-pill text-signal-500 bg-signal-bg px-2.5 py-0.5 text-[10px]">
                {agent?.persona ?? '—'}
              </span>
            </div>
            <p className="text-[13px] text-ink-400 mt-0.5">Real-time editorial intelligence &amp; decision automation</p>
            <p className="mt-1 font-mono text-[11px] text-ink-500">
              Last updated <span className="text-ink-300">{formatTimestamp(agent?.lastActionAt)}</span>
              <span className="mx-2 text-ink-700">•</span>
              Next cycle <span className="text-ink-300">{formatTimestamp(agent?.nextCycleAt)}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="panel inline-flex items-center gap-2 rounded-lg px-3 py-2">
            <span className="relative flex h-2 w-2">
              {isOnline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-publish-500 opacity-60" />}
              <span className={`relative inline-flex h-2 w-2 rounded-full ${isOnline ? 'bg-publish-500' : 'bg-ink-500'}`} />
            </span>
            <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-ink-100">{status}</span>
            <span className="hidden xl:inline text-ink-500 text-[11px]">— no human approval in the loop</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.('settings')}
            aria-label="Settings"
            className="h-9 w-9 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 hover:text-ink-100 hover:bg-white/5"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.65 1.65 0 004.6 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.65 1.65 0 009 4.6a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </button>

          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false) }}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="relative h-9 w-9 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 hover:text-ink-100 hover:bg-white/5"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                <path d="M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.94 1.94 0 003.4 0" />
              </svg>
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-reject-500 text-[9px] font-bold text-ink-950 flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-11 w-80 panel rounded-xl shadow-glow z-30 overflow-hidden">
                <div className="px-3.5 py-2.5 border-b border-ink-700/70">
                  <p className="text-xs font-medium text-ink-100">Recent activity</p>
                  <p className="text-[11px] text-ink-500">Last {recentActivity.length} editorial events</p>
                </div>
                <ul className="max-h-80 overflow-y-auto divide-y divide-ink-800/80">
                  {recentActivity.map((ev) => (
                    <li key={ev.id} className="px-3.5 py-2.5">
                      <p className="text-[11px] uppercase tracking-wide text-ink-500 font-mono">{ev.type.replace('_', ' ')}</p>
                      <p className="text-xs text-ink-200 truncate">{ev.topic}</p>
                      <p className="text-[10px] text-ink-600 mt-0.5">{timeAgo(ev.ts)}</p>
                    </li>
                  ))}
                  {recentActivity.length === 0 && (
                    <li className="px-3.5 py-6 text-xs text-ink-500 text-center">No activity yet.</li>
                  )}
                </ul>
                <button
                  type="button"
                  onClick={() => { onNavigate?.('activity'); setNotifOpen(false) }}
                  className="w-full text-center py-2.5 text-xs text-signal-400 hover:text-signal-500 border-t border-ink-700/70"
                >
                  View all activity
                </button>
              </div>
            )}
          </div>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false) }}
              aria-label="Profile"
              aria-expanded={profileOpen}
              className="h-9 w-9 rounded-lg bg-gradient-to-br from-signal-500 to-evaluate-500 flex items-center justify-center font-display text-xs font-semibold text-ink-950"
            >
              {(agent?.persona ?? 'AI').slice(0, 2).toUpperCase()}
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-11 w-64 panel rounded-xl shadow-glow z-30 overflow-hidden">
                <div className="px-4 py-3.5 border-b border-ink-700/70">
                  <p className="text-sm font-medium text-ink-100">{agent?.persona ?? '—'}</p>
                  <p className="text-[11px] text-ink-500 mt-0.5">{agent?.domain ?? '—'}</p>
                </div>
                <div className="px-4 py-3 flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${isOnline ? 'bg-publish-500' : 'bg-ink-500'}`} />
                  <span className="text-xs text-ink-300">{status}</span>
                </div>
                <button
                  type="button"
                  onClick={() => { onNavigate?.('settings'); setProfileOpen(false) }}
                  className="w-full text-center py-2.5 text-xs text-signal-400 hover:text-signal-500 border-t border-ink-700/70"
                >
                  View persona settings
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
