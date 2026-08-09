# PROMPTS.md — Build Log / Vibe-Coding Verification

This project was built through an extended, iterative conversation with
Claude (Anthropic), starting from an existing MVP codebase and evolving it
through problem-statement alignment, bug fixes, a full dashboard redesign,
and production deployment. Below is the real chronological sequence of
prompts that drove the build — summarized/translated from the original
session (much of it was in Hindi/Hinglish) for readability, not fabricated
or reordered.

---

## Phase 1 — Problem statement alignment

1. **"Check this project against the hackathon problem statement and tell
   me what's missing."** — Uploaded the existing codebase + problem
   statement. Claude audited discovery, editorial judgment, memory,
   persona consistency, autonomous publishing, and the API contract
   against spec, and identified one real gap: with a short cycle interval,
   the demo topic set would exhaust within ~70 seconds, after which the
   agent would only ever re-discover duplicates for the rest of a 48h
   window.

2. **Fix applied**: a time-gated topic backlog (`data/topic_backlog.json`)
   spanning the full 48h window via `release_after_minutes`, plus a
   multi-angle deterministic writer voice and richer PUBLISH rationale
   text.

3. **"The RSS feed logs show a 404 for Anthropic News."** — Claude
   verified Anthropic doesn't publish an official RSS feed at all, removed
   that dead source, corrected a stale DeepMind blog URL, and added
   arXiv/Hugging Face as live sources.

4. **"After running for a while, everything shows as rejected/duplicate
   and testing doesn't progress."** — Claude diagnosed that live RSS
   re-fetches the same headlines every cycle (feeds don't update every 10s),
   correctly get marked duplicates, and that the backlog's first extra
   item wasn't scheduled to unlock for ~55 minutes — too slow for a short
   manual test. Front-loaded the backlog schedule.

5. **"Now everything shows 200 rejected and testing doesn't progress
   further."** — Claude found the real bug: live feeds return more items
   per cycle than the candidate cap, crowding out the backlog entirely.
   Fixed by reserving guaranteed backlog slots every cycle.

---

## Phase 2 — Dashboard metrics bugs

6. **"What's the difference between 'Published Feed' and 'Published' in
   the Decision Room, and why did Published go from 2 to 1, and why does
   Evaluated never go above 200 while Discovered keeps growing?"** —
   Claude traced this to a single root cause: `list_decisions()` /
   `list_posts()` silently defaulted to `limit=200` (a sliding window),
   so metrics and even published posts could age out and disappear from
   the feed as new decisions accumulated. `topicsDiscovered` used an
   explicit unbounded limit and so didn't show the bug.

7. **"Fix everything, and don't name the persona/project Sentinel."** —
   Claude fixed the `limit=200` bug across `feed.py` (decisions, posts,
   topics all now effectively unbounded), added a per-agent deterministic
   jitter to the backlog so different agent runs don't all unlock/score
   identically (explaining a separately-reported "same pattern every
   time" symptom), and renamed the default persona from Sentinel to
   Cipher throughout the codebase, tests, and docs.

8. **"Is the project actually ready for the problem statement, for real?"**
   — Claude walked every PS requirement against the actual code
   (schemas, endpoint shapes, sort order, timestamp format) rather than
   giving a blind yes, and flagged the one genuine unverifiable gap: no
   real `uvicorn`/`npm run dev` execution was possible in the build
   sandbox (no network), so a local smoke test was recommended before
   submission.

---

## Phase 3 — Dashboard redesign

9. **Uploaded a reference screenshot: "Make the UI of our project look
   like this, don't change functionality."** — Claude rebuilt the entire
   frontend (sidebar navigation, top bar, stat tiles, paginated Decision
   Room cards, Live Activity feed, dependency-free SVG charts for
   performance/decisions-overview, System Health, Settings) while keeping
   the same API calls, same 3s polling, and deriving every displayed
   number from real backend data — no fabricated metrics.

10. **"The top-right profile/notification/settings icons don't do
    anything."** — Claude added working `onClick` handlers: settings and
    profile now navigate to the Settings page, and notifications open a
    real dropdown of the last activity events.

---

## Phase 4 — Deployment

11. **"We need to deploy this live, and does it need to run forever or
    can it stop?"** — Claude explained the ~48h continuous-operation
    requirement from the spec, added a multi-stage `Dockerfile` (builds
    the frontend and serves it from the same FastAPI process/port),
    a `Procfile` for buildpack hosts, and a `DB_FILE`/`DB_DIR` env
    override so SQLite memory can live on a persistent volume.

12. **"Completely free, zero cost."** — Claude recommended Render's free
    tier paired with an UptimeRobot health-check pinger (both require no
    card), and walked through account setup, GitHub push, Docker
    auto-detection, calling `/init` once, and setting up the pinger —
    including exact `curl`/PowerShell/CMD commands for a non-technical
    user, step by step, troubleshooting a `localhost` connection-refused
    screenshot along the way.

---

## Phase 5 — Final verification and regression fix

13. **"Final check — is there any error in our project? Check everything
    deeply."** — Claude re-ran a full offline regression suite (since the
    sandbox has no network to run a live server) and discovered that an
    intermediate zip re-upload during the UI-redesign phase had silently
    *reverted* two earlier fixes (the `limit=200` feed bug and the
    per-agent backlog jitter) back into the working copy — meaning the
    live Render deployment was still running the buggy version. Both
    fixes were re-applied and re-verified with synthetic 250+-decision
    simulations before repackaging.

14. **"Push it, give me the commands."** — Claude provided exact
    `git`/CMD and then VS Code Source-Control-panel steps to get the
    corrected code back into the GitHub repo and trigger a Render
    redeploy, including re-initializing the agent afterward since the
    fresh container resets the SQLite memory.

---

## What this documents

Every fix above was made in direct response to something observed in a
real run of the app (an RSS 404 in the logs, a metric that shouldn't have
dropped, a screenshot of a broken page, a diff against the actual API
spec) — not a one-shot generation. The build log above is the accurate
order of that iteration.
