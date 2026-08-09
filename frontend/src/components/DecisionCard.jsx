import ScoreBar from './ScoreBar.jsx'
import SourceList from './SourceList.jsx'

const DECISION_STYLES = {
  PUBLISH: { ring: 'border-publish-500/25', text: 'text-publish-400', bg: 'bg-publish-bg', label: 'Published' },
  REJECT: { ring: 'border-reject-500/25', text: 'text-reject-400', bg: 'bg-reject-bg', label: 'Rejected' },
  DEFER: { ring: 'border-defer-500/25', text: 'text-defer-400', bg: 'bg-defer-bg', label: 'Deferred' },
}

const SCORE_ORDER = ['relevance', 'novelty', 'recency', 'personaFit', 'sourceQuality', 'impact', 'duplicateRisk']

// A small, deterministic (hash-based, not random) set of glyph + tint
// pairings so cards read as visually distinct at a glance without
// fabricating any category the backend doesn't actually give us.
const GLYPHS = [
  { tint: 'text-signal-500', bg: 'bg-signal-bg', path: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></> },
  { tint: 'text-evaluate-500', bg: 'bg-evaluate-bg', path: <><path d="M12 2l7 4v6c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-4z" /></> },
  { tint: 'text-blue-500', bg: 'bg-blue-bg', path: <><rect x="3" y="4" width="18" height="14" rx="2" /><path d="M8 21h8M12 18v3" /></> },
  { tint: 'text-violet-500', bg: 'bg-violet-bg', path: <><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.5-3.5a5 5 0 01-6.5 6.5l-6.6 6.6a2.12 2.12 0 01-3-3l6.6-6.6a5 5 0 016.5-6.5l-3.5 3.5z" /></> },
  { tint: 'text-publish-500', bg: 'bg-publish-bg', path: <><path d="M4 19.5A2.5 2.5 0 016.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z" /></> },
]

function pickGlyph(seed) {
  let hash = 0
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  return GLYPHS[hash % GLYPHS.length]
}

function formatDate(iso) {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch {
    return null
  }
}

export default function DecisionCard({ decision }) {
  const style = DECISION_STYLES[decision.decision] ?? DECISION_STYLES.DEFER
  const glyph = pickGlyph(decision.topic || decision.id)
  const decidedAt = formatDate(decision.timestamp)

  return (
    <article className={`panel panel-lift rounded-xl border ${style.ring} p-4 flex flex-col gap-3.5`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`icon-tile h-10 w-10 shrink-0 ${glyph.tint} ${glyph.bg}`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
            {glyph.path}
          </svg>
        </span>
        <span className={`badge-pill ${style.text} ${style.bg} px-2.5 py-1 text-[10px]`}>{style.label}</span>
      </div>

      <h3 className="font-display text-sm font-medium text-ink-100 leading-snug">{decision.topic}</h3>

      <div className="grid grid-cols-1 gap-1.5">
        {SCORE_ORDER.map((key) => (
          <ScoreBar key={key} scoreKey={key} value={decision.scores[key]} />
        ))}
      </div>

      <div className={`rounded-lg bg-black/25 px-3 py-2.5 border-l-2 ${style.ring}`}>
        <p className={`font-mono text-[10px] uppercase tracking-wide mb-1 ${style.text}`}>Why {style.label.toLowerCase()}</p>
        <p className="text-sm text-ink-200 leading-relaxed">{decision.reason}</p>
        {decision.duplicateOf && (
          <p className="text-[11px] text-ink-500 mt-1.5">
            Matched prior topic: <span className="text-ink-300">{decision.duplicateOf.title}</span>
          </p>
        )}
      </div>

      {decision.decision === 'PUBLISH' && <SourceList sources={decision.sources} />}

      {decidedAt && (
        <p className="font-mono text-[10px] text-ink-600">
          Discovered {decidedAt}
          {decision.sources?.length > 0 && <> · {decision.sources.length} source{decision.sources.length > 1 ? 's' : ''}</>}
        </p>
      )}
    </article>
  )
}
