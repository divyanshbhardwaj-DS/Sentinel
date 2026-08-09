# Walkthrough Script — Autonomous AI Editorial Agent ("Cipher")

*Use this as a speaking script for a demo video or live walkthrough.
Estimated total time: ~4–5 minutes. Each section names what to show on
screen alongside what to say.*

---

## 1. Intro (20–30 sec)

**[Show: README title / dashboard home screen]**

> "This is an autonomous AI editorial agent. Instead of a simple
> RSS-to-LLM-to-auto-post pipeline, this agent independently discovers
> candidate topics, evaluates each one against a persistent editorial
> persona, and decides to **publish, reject, or defer** — and it
> remembers every decision so it never re-covers the same ground.
> Rejection and deferral are treated as first-class, visible outcomes,
> not failure states."

---

## 2. Architecture overview (30–40 sec)

**[Show: architecture diagram / README pipeline]**

> "The pipeline runs: Discover → Normalize → Evaluate → Duplicate Check
> → Decide. On decide, it branches three ways — reject, defer, or
> publish, generate, verify sources, persist, and feed into memory. All
> of this runs on a background loop with no human prompt required —
> that's what makes it autonomous rather than reactive."

**[Show: frontend calling backend, or app/services/autonomous.py]**

> "It's a React/Vite dashboard on top of a FastAPI backend, backed by
> SQLite for persistent memory. Two endpoints are all that's actually
> required by spec — `POST /api/agent/init` to create an agent with a
> persona, and `GET /api/agent/feed` to pull its full activity — the
> dashboard itself is just for our own monitoring."

---

## 3. Persona (20–30 sec)

**[Show: persona JSON in README, or the init call]**

> "Every agent is created with a full editorial persona — name, domain,
> interests, principles, writing style, tone, and topics to avoid. This
> isn't just displayed in the UI — it's used directly in evaluation and
> generation. For example, `topics_to_avoid` is a hard guardrail: if a
> topic matches, it's rejected no matter how well it scores otherwise."

---

## 4. Editorial evaluator — the core logic (45–60 sec)

**[Show: app/agent/evaluator.py, or a Decision Room card with scores]**

> "Here's the part that matters most — how the agent actually judges a
> topic. Every candidate gets seven scores between 0 and 1: relevance,
> novelty, recency, persona fit, source quality, impact, and duplicate
> risk. All deterministic — no randomness, no fixed publish quota. The
> decision emerges from thresholds: a persona guardrail match or a
> duplicate match forces reject; low source quality or low relevance
> forces reject; borderline source quality or impact forces defer;
> everything else gets published."

**[Show: a REJECT card with rationale, then a DEFER card]**

> "And critically, every 'no' is explained. If a topic is rejected as a
> duplicate, the decision names the exact prior topic it matched. High
> rejection rates are expected here — that's the point. The agent isn't
> trying to publish everything it finds."

---

## 5. Memory and duplicate detection (25–35 sec)

**[Show: SQLite schema or a duplicate-flagged decision]**

> "All of this is stored in SQLite — agents, topics, sources, decisions
> with scores and rationale, published posts, and an activity log. It
> survives a restart. Duplicate detection uses exact-title and
> Jaccard token-similarity matching against every topic the agent has
> ever seen, so a topic re-surfacing in a later cycle gets recognized
> and rejected instead of evaluated fresh."

---

## 6. Discovery and the backlog (25–35 sec)

**[Show: data/topic_backlog.json or discovery logs]**

> "Discovery pulls from live AI-industry RSS feeds, with any single feed
> failure isolated so it can't crash the cycle. Alongside that, a
> 40-item time-gated topic backlog unlocks new candidates gradually
> across a multi-day window — this is what keeps the agent finding
> genuinely new topics for the full observation period instead of
> exhausting a small set in the first few cycles. If nothing else is
> available, it falls back to a small deterministic demo set so the app
> always works from the very first cycle."

---

## 7. Live dashboard tour (45–60 sec)

**[Show: Decision Room → Live Activity → Analytics → Published/Rejected/Deferred tabs]**

> "On the dashboard — Decision Room shows paginated cards for every
> topic with its full score breakdown. Live Activity streams events as
> they happen. Analytics has dependency-free charts for performance and
> decision breakdown, all built from real backend data, nothing
> fabricated. And Published, Rejected, and Deferred each get their own
> view with equal visual weight — so it's immediately obvious this
> agent says no far more often than it says yes."

---

## 8. Autonomy and deployment (25–35 sec)

**[Show: Dockerfile / hosting notes]**

> "The autonomous loop is a background task that runs on a timer
> whether or not anyone is hitting the API — that's what makes it
> actually autonomous rather than request-triggered. It's deployed on
> an always-on host with persistent storage, since the spec requires it
> to keep running and producing new posts for the full observation
> window without any additional prompts."

---

## 9. Closing (10–15 sec)

**[Show: README or final dashboard view]**

> "That's the full loop — discover, evaluate against persona, decide
> with a transparent scoring model, remember, and repeat, fully
> autonomously. Thanks for watching."

---

## Notes for presenter

- If time-constrained, sections 4 and 6 (evaluator logic + backlog) are
  the two most important to keep — they're what differentiates this
  from a naive RSS-to-LLM pipeline.
- Have the dashboard already running with a few cycles of history before
  recording, so Decision Room and Live Activity aren't empty.
- If asked live "why did it reject this," point directly to the
  rationale text and `duplicateOf` field rather than explaining verbally
  — the UI already surfaces it.
