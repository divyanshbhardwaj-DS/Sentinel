import { useEffect, useRef, useState } from 'react'
import { getAgentFeed, initAgent } from '../lib/agentFeedAdapter.js'

const POLL_INTERVAL_MS = 3000

export function useAgentFeed() {
  const [agentId, setAgentId] = useState(null)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const timerRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    async function start() {
      try {
        // localStorage (not sessionStorage): sessionStorage clears on every
        // new tab/window, so closing and reopening the browser during
        // manual testing was silently spinning up a brand-new agent each
        // time — counters would look like they "reset to 0" because you
        // were actually looking at a different agent, not the same one
        // continuing. localStorage persists across tabs/restarts, so the
        // same agent (and its real published/evaluated history) keeps
        // showing until you explicitly clear it.
        const stored = localStorage.getItem('editorialAgentId')
        const id = stored || (await initAgent()).agentId
        localStorage.setItem('editorialAgentId', id)
        if (!cancelled) setAgentId(id)
      } catch (err) {
        if (!cancelled) { setError(err); setLoading(false) }
      }
    }
    start()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (!agentId) return
    let cancelled = false
    async function load(initial=false) {
      try {
        if (initial) setLoading(true)
        const feed = await getAgentFeed(agentId)
        if (!cancelled) { setData(feed); setError(null) }
      } catch (err) {
        // A stored agentId can outlive the agent it points to — e.g. the
        // server's DB file was reset (dev testing, redeploy) while the
        // browser still has an old id in localStorage. Without recovery
        // that combination gets stuck: every poll 404s forever, since
        // nothing ever clears the stale id. Auto-recover by dropping it
        // and minting a fresh agent, same as a first-ever visit.
        if (err.status === 404) {
          localStorage.removeItem('editorialAgentId')
          try {
            const fresh = await initAgent()
            localStorage.setItem('editorialAgentId', fresh.agentId)
            if (!cancelled) { setAgentId(fresh.agentId); setError(null) }
          } catch (initErr) {
            if (!cancelled) setError(initErr)
          }
          return
        }
        if (!cancelled) setError(err)
      } finally {
        if (!cancelled && initial) setLoading(false)
      }
    }
    load(true)
    timerRef.current = setInterval(() => load(false), POLL_INTERVAL_MS)
    // Manual "Refresh" button in the UI just asks for an immediate poll —
    // it doesn't call any endpoint the auto-poll loop wasn't already going
    // to call on its own, it just doesn't make the person wait ~3s for it.
    const onManualRefresh = () => load(false)
    window.addEventListener('agentfeed:refresh', onManualRefresh)
    return () => {
      cancelled = true
      clearInterval(timerRef.current)
      window.removeEventListener('agentfeed:refresh', onManualRefresh)
    }
  }, [agentId])

  return { data, loading, error, agentId }
}
