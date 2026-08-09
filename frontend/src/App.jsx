import { useEffect, useMemo, useRef, useState } from 'react'
import Sidebar from './components/layout/Sidebar.jsx'
import TopBar from './components/layout/TopBar.jsx'
import StatsRow from './components/StatsRow.jsx'
import DecisionRoom from './components/DecisionRoom.jsx'
import LiveActivity from './components/LiveActivity.jsx'
import PublishedFeed from './components/PublishedFeed.jsx'
import SettingsPanel from './components/SettingsPanel.jsx'
import LineChartCard from './components/charts/LineChartCard.jsx'
import DonutChartCard from './components/charts/DonutChartCard.jsx'
import TopTopicsByImpact from './components/TopTopicsByImpact.jsx'
import SystemHealth from './components/SystemHealth.jsx'
import { useAgentFeed } from './hooks/useAgentFeed.js'

const HISTORY_LIMIT = 24

function pctDelta(curr, prev) {
  if (prev === null || prev === undefined || prev === 0 || curr === null || curr === undefined) return null
  const change = ((curr - prev) / prev) * 100
  if (Math.abs(change) < 0.5) return { tone: 'flat', text: 'No change' }
  return { tone: change > 0 ? 'up' : 'down', text: `${change > 0 ? '+' : ''}${change.toFixed(0)}% vs last cycle` }
}

export default function App() {
  const { data, loading, error } = useAgentFeed()
  const [route, setRoute] = useState('overview')
  const [navOpen, setNavOpen] = useState(false)
  const [history, setHistory] = useState([])
  const prevMetricsRef = useRef(null)

  // Sample real derived accuracy/success values on every successful poll so
  // the performance chart has an actual (if short) time series, instead of
  // fabricating trend data the backend never reported.
  useEffect(() => {
    if (!data?.metrics) return
    const evaluated = data.metrics.topicsEvaluated ?? 0
    const published = data.metrics.postsPublished ?? 0
    const accuracy = evaluated ? 1 - (data.metrics.duplicateRate ?? 0) : null
    const success = published ? (data.metrics.sourceBackedPct ?? null) : null
    setHistory((h) => {
      const last = h[h.length - 1]
      if (last && last.accuracy === accuracy && last.success === success) return h
      const next = [...h, { accuracy, success }]
      return next.length > HISTORY_LIMIT ? next.slice(next.length - HISTORY_LIMIT) : next
    })
  }, [data?.metrics])

  const deltas = useMemo(() => {
    const prev = prevMetricsRef.current
    const curr = data?.metrics
    const out = {}
    if (curr) {
      if (prev) {
        out.discovered = pctDelta(curr.topicsDiscovered, prev.topicsDiscovered)
        out.evaluated = pctDelta(curr.topicsEvaluated, prev.topicsEvaluated)
        out.rejected = pctDelta(curr.topicsRejected, prev.topicsRejected)
        out.deferred = pctDelta(curr.topicsDeferred, prev.topicsDeferred)
        out.published = pctDelta(curr.postsPublished, prev.postsPublished)
      }
      prevMetricsRef.current = curr
    }
    return out
  }, [data?.metrics])

  const recentActivityCount = useMemo(() => {
    if (!data?.activity) return 0
    const cutoff = Date.now() - 10 * 60_000
    return data.activity.filter((ev) => new Date(ev.ts).getTime() >= cutoff).length
  }, [data?.activity])

  function handleNavigate(key) {
    setRoute(key)
    setNavOpen(false)
  }

  function handleRefresh() {
    // Manual, immediate poll — purely a convenience on top of the existing
    // 3s auto-poll loop; doesn't add or change any backend behavior.
    window.dispatchEvent(new Event('agentfeed:refresh'))
  }

  const isOnline = (data?.agent?.status ?? 'AUTONOMOUS') === 'AUTONOMOUS'

  return (
    <div className="min-h-screen flex text-ink-100 font-sans">
      <Sidebar route={route} onNavigate={handleNavigate} agentStatus={data?.agent?.status} open={navOpen} onClose={() => setNavOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar agent={data?.agent} activity={data?.activity ?? []} unreadCount={recentActivityCount} onMenuClick={() => setNavOpen((v) => !v)} onNavigate={handleNavigate} />

        <main className="flex-1 px-4 sm:px-6 py-6 flex flex-col gap-6 min-w-0">
          {loading && !data && (
            <div className="py-24 text-center text-ink-400 text-sm">Starting autonomous editor…</div>
          )}
          {error && (
            <div className="rounded-xl border border-reject-500/40 bg-reject-bg text-reject-400 px-4 py-3 text-sm">
              Failed to load agent: {error.message}
            </div>
          )}

          {data && (
            <>
              <StatsRow metrics={data.metrics} deltas={deltas} />

              {route === 'overview' && (
                <>
                  <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start min-w-0">
                    <DecisionRoom decisions={data.decisions} onRefresh={handleRefresh} />
                    <LiveActivity events={data.activity} compact />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
                    <LineChartCard
                      title="Editorial Performance"
                      subtitle="Accuracy & success rate over time"
                      series={[
                        { label: 'Accuracy Rate', color: '#38bdf8', points: history.map((h) => h.accuracy ?? 0) },
                        { label: 'Success Rate', color: '#c084fc', points: history.map((h) => h.success ?? 0) },
                      ]}
                    />
                    <DonutChartCard
                      title="Decisions Overview"
                      subtitle="Distribution of editorial decisions"
                      segments={[
                        { label: 'Published', value: data.metrics.postsPublished ?? 0, color: '#34d399' },
                        { label: 'Rejected', value: data.metrics.topicsRejected ?? 0, color: '#f87171' },
                        { label: 'Deferred', value: data.metrics.topicsDeferred ?? 0, color: '#f59e0b' },
                      ]}
                    />
                    <TopTopicsByImpact decisions={data.decisions} />
                    <SystemHealth online={isOnline} />
                  </div>
                </>
              )}

              {route === 'decisions' && <DecisionRoom decisions={data.decisions} onRefresh={handleRefresh} />}
              {route === 'evaluations' && (
                <DecisionRoom decisions={data.decisions} onRefresh={handleRefresh} title="Evaluations"
                  subtitle="Every topic the agent has scored, in either direction." />
              )}
              {route === 'discoveries' && (
                <DecisionRoom decisions={data.decisions} onRefresh={handleRefresh} title="Discoveries"
                  subtitle="Topics the agent has surfaced from live sources and the editorial backlog." />
              )}
              {route === 'rejected' && (
                <DecisionRoom decisions={data.decisions} initialFilter="REJECT" title="Rejected"
                  subtitle="Topics that didn't clear the editorial bar." />
              )}
              {route === 'deferred' && (
                <DecisionRoom decisions={data.decisions} initialFilter="DEFER" title="Deferred"
                  subtitle="Topics held back for weak or insufficient evidence." />
              )}
              {route === 'published' && <PublishedFeed posts={data.posts} />}
              {route === 'activity' && <LiveActivity events={data.activity} />}
              {route === 'analytics' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
                  <LineChartCard
                    title="Editorial Performance"
                    subtitle="Accuracy & success rate over time"
                    series={[
                      { label: 'Accuracy Rate', color: '#38bdf8', points: history.map((h) => h.accuracy ?? 0) },
                      { label: 'Success Rate', color: '#c084fc', points: history.map((h) => h.success ?? 0) },
                    ]}
                  />
                  <DonutChartCard
                    title="Decisions Overview"
                    subtitle="Distribution of editorial decisions"
                    segments={[
                      { label: 'Published', value: data.metrics.postsPublished ?? 0, color: '#34d399' },
                      { label: 'Rejected', value: data.metrics.topicsRejected ?? 0, color: '#f87171' },
                      { label: 'Deferred', value: data.metrics.topicsDeferred ?? 0, color: '#f59e0b' },
                    ]}
                  />
                  <TopTopicsByImpact decisions={data.decisions} limit={6} />
                  <SystemHealth online={isOnline} />
                </div>
              )}
              {route === 'settings' && <SettingsPanel agent={data.agent} />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}
