function Field({ label, children }) {
  return (
    <div className="py-3 flex items-start justify-between gap-4 border-b border-ink-700/60 last:border-b-0">
      <span className="font-mono text-[11px] uppercase tracking-wide text-ink-500 shrink-0 pt-0.5">{label}</span>
      <div className="text-sm text-ink-200 text-right min-w-0">{children}</div>
    </div>
  )
}

function Pills({ items, tone = 'text-ink-300 bg-ink-800 border-ink-700' }) {
  if (!items?.length) return <span className="text-ink-600">—</span>
  return (
    <div className="flex flex-wrap gap-1.5 justify-end">
      {items.map((it) => (
        <span key={it} className={`rounded-full border px-2.5 py-0.5 text-[11px] ${tone}`}>{it}</span>
      ))}
    </div>
  )
}

export default function SettingsPanel({ agent }) {
  return (
    <section aria-label="Agent settings" className="flex flex-col gap-4 max-w-2xl">
      <div>
        <h2 className="font-display text-base font-semibold text-ink-100">Settings</h2>
        <p className="text-[12px] text-ink-500 mt-0.5">
          Read-only — the persona was fixed at initialization and can't be changed after the agent starts running autonomously.
        </p>
      </div>

      <div className="panel rounded-xl px-4">
        <Field label="Persona">{agent?.persona ?? '—'}</Field>
        <Field label="Domain">{agent?.domain ?? '—'}</Field>
        <Field label="Status">
          <span className="badge-pill text-publish-400 bg-publish-bg px-2.5 py-0.5 text-[10px]">{agent?.status ?? '—'}</span>
        </Field>
        <Field label="Tone">{agent?.tone || '—'}</Field>
        <Field label="Interests"><Pills items={agent?.interests} tone="text-signal-400 bg-signal-bg border-signal-500/30" /></Field>
        <Field label="Topics avoided"><Pills items={agent?.topicsToAvoid} tone="text-reject-400 bg-reject-bg border-reject-500/30" /></Field>
      </div>
    </section>
  )
}
