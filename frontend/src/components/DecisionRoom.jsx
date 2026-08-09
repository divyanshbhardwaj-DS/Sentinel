import { useEffect, useMemo, useState } from 'react'
import DecisionCard from './DecisionCard.jsx'

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'PUBLISH', label: 'Published' },
  { key: 'REJECT', label: 'Rejected' },
  { key: 'DEFER', label: 'Deferred' },
]

const FILTER_ACTIVE_CLASS = {
  ALL: 'bg-ink-700 text-ink-100 border-ink-600',
  PUBLISH: 'bg-publish-bg text-publish-400 border-publish-500/40',
  REJECT: 'bg-reject-bg text-reject-400 border-reject-500/40',
  DEFER: 'bg-defer-bg text-defer-400 border-defer-500/40',
}

const PAGE_SIZE = 3

export default function DecisionRoom({ decisions = [], onRefresh, title = 'Editorial Decision Room', subtitle, initialFilter = 'ALL' }) {
  const [filter, setFilter] = useState(initialFilter)
  const [page, setPage] = useState(0)

  const counts = useMemo(() => {
    const c = { ALL: decisions.length, PUBLISH: 0, REJECT: 0, DEFER: 0 }
    for (const d of decisions) c[d.decision] = (c[d.decision] ?? 0) + 1
    return c
  }, [decisions])

  const visible = useMemo(() => {
    const sorted = [...decisions].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    return filter === 'ALL' ? sorted : sorted.filter((d) => d.decision === filter)
  }, [decisions, filter])

  const pageCount = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  useEffect(() => { setPage(0) }, [filter])
  useEffect(() => { if (page > pageCount - 1) setPage(0) }, [pageCount, page])

  const pageItems = visible.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)

  return (
    <section aria-label="Editorial decision room" className="flex flex-col gap-4 min-h-0">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-ink-100">{title}</h2>
          <p className="text-[12px] text-ink-500 mt-0.5">
            {subtitle ?? 'Every evaluated topic, every score, every reason — publish and reject decisions shown with equal weight.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex gap-1.5 flex-wrap">
            {FILTERS.map((f) => {
              const active = filter === f.key
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active ? FILTER_ACTIVE_CLASS[f.key] : 'border-ink-700 text-ink-400 hover:text-ink-200'
                  }`}
                >
                  {f.label} <span className="tabular-nums opacity-70">({counts[f.key] ?? 0})</span>
                </button>
              )
            })}
          </div>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink-700 px-3 py-1.5 text-xs font-medium text-ink-300 hover:text-ink-100 hover:bg-white/5 transition-colors"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
                <path d="M21 12a9 9 0 10-2.6 6.36M21 4v6h-6" />
              </svg>
              Refresh
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {pageItems.map((decision) => (
          <DecisionCard key={decision.id} decision={decision} />
        ))}
        {visible.length === 0 && (
          <p className="text-sm text-ink-500 col-span-full text-center py-10">No decisions in this category yet.</p>
        )}
      </div>

      {visible.length > PAGE_SIZE && (
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setPage(0)}
            disabled={page === 0}
            className="h-8 w-8 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 disabled:opacity-30 hover:text-ink-100 hover:bg-white/5"
            aria-label="First page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M18 17l-5-5 5-5M11 17l-5-5 5-5" /></svg>
          </button>
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            className="h-8 w-8 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 disabled:opacity-30 hover:text-ink-100 hover:bg-white/5"
            aria-label="Previous page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M15 19l-7-7 7-7" /></svg>
          </button>
          <span className="font-mono text-xs text-ink-400 tabular-nums px-1">{page + 1} / {pageCount}</span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            disabled={page >= pageCount - 1}
            className="h-8 w-8 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 disabled:opacity-30 hover:text-ink-100 hover:bg-white/5"
            aria-label="Next page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <button
            type="button"
            onClick={() => setPage(pageCount - 1)}
            disabled={page >= pageCount - 1}
            className="h-8 w-8 rounded-lg border border-ink-700 flex items-center justify-center text-ink-300 disabled:opacity-30 hover:text-ink-100 hover:bg-white/5"
            aria-label="Last page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5"><path d="M6 17l5-5-5-5M13 17l5-5-5-5" /></svg>
          </button>
        </div>
      )}
    </section>
  )
}
