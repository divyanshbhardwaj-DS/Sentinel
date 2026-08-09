# PROMPTS.md — Build Log / Vibe-Coding Verification

This project was built through an extended, iterative conversation with
Claude (Anthropic) — not a single generation pass. It started from an
existing MVP codebase and evolved through repeated rounds of spec
alignment, live bug-hunting, a reference-image-driven UI rebuild, deep
"check everything" verification passes, and production deployment
support. Below is the real chronological sequence of prompts that drove
the build, expanded here with the sub-rounds and follow-ups that were
part of the actual session — summarized/translated from the original
conversation (much of it was in Hindi/Hinglish) for readability, not
fabricated, invented, or reordered.

---

## Phase 1 — Problem statement alignment (5 prompts)

1. **"Check this project against the hackathon problem statement and tell
   me what's missing."** — Uploaded the existing codebase + problem
   statement together. Claude audited discovery, editorial judgment,
   memory, persona consistency, autonomous publishing, and the API
   contract line-by-line against the spec, and identified one real gap:
   with a short cycle interval, the demo topic set would exhaust within
   ~70 seconds, after which the agent would only ever re-discover
   duplicates for the rest of a 48h observation window.

2. **"Fix that gap."** — Claude implemented a time-gated topic backlog
   (`data/topic_backlog.json`, 40 original scenarios) spanning the full
   48h window via a `release_after_minutes` schedule per item, plus a
   multi-angle deterministic writer voice so generated posts on similar
   topics don't read identically, and richer PUBLISH rationale text
   explaining *why* a topic scored the way it did.

3. **"The RSS feed logs show a 404 for Anthropic News."** — Reported
   directly from real console output during a manual run. Claude
   verified Anthropic doesn't publish an official RSS feed at all,
   removed that dead source, corrected a stale DeepMind blog URL that
   had silently moved, and added arXiv and Hugging Face as new live
   sources to keep discovery breadth up.

4. **"After running for a while, everything shows as rejected/duplicate
   and testing doesn't progress."** — A live-testing bug report. Claude
   diagnosed that live RSS re-fetches the same headlines every cycle
   (feeds don't update every 10s), which correctly get marked
   duplicates, and separately that the backlog's first extra item wasn't
   scheduled to unlock for ~55 minutes — far too slow for a short manual
   test session. Front-loaded the backlog release schedule so testing
   could actually observe PUBLISH/DEFER outcomes within minutes.

5. **"Now everything shows 200 rejected and testing doesn't progress
   further."** — A second, different symptom after fix #4, reported from
   another live run. Claude found the real bug this time: live feeds
   were returning more candidate items per cycle than the candidate cap,
   crowding the backlog entries out entirely before they ever got
   evaluated. Fixed by reserving guaranteed backlog slots every cycle
   regardless of how many live RSS items came in.

---

## Phase 2 — Dashboard metrics bugs (3 prompts, deep root-cause tracing)

6. **"What's the difference between 'Published Feed' and 'Published' in
   the Decision Room, and why did Published go from 2 to 1, and why does
   Evaluated never go above 200 while Discovered keeps growing?"** — A
   single prompt bundling three separate observed symptoms from the live
   dashboard. Claude traced all three to one root cause:
   `list_decisions()` / `list_posts()` silently defaulted to `limit=200`
   (a sliding window), so metrics — and even already-published posts —
   could age out and disappear from the feed as new decisions
   accumulated. `topicsDiscovered` used a separate, explicitly unbounded
   query, which is why only that number kept growing correctly and
   exposed the inconsistency.

7. **"Fix everything, and don't name the persona/project Sentinel."** —
   Two instructions in one prompt. Claude fixed the `limit=200` bug
   across `feed.py` so decisions, posts, and topics are all effectively
   unbounded; added a per-agent deterministic jitter to the backlog so
   different agent runs don't all unlock and score identically
   (independently explaining a separately-reported "same pattern every
   time" symptom from an earlier test); and renamed the default persona
   from Sentinel to Cipher throughout the codebase, tests, and
   documentation — not just the display label.

8. **"Is the project actually ready for the problem statement, for
   real?"** — A deliberate re-verification prompt, asked to push back on
   any earlier premature "yes." Claude walked every problem-statement
   requirement against the actual code — response schemas, endpoint
   shapes, sort order, ISO timestamp format — instead of giving a blind
   confirmation, and flagged the one genuine unverifiable gap: no real
   `uvicorn` / `npm run dev` execution was possible inside the build
   sandbox (no network access there), so a local smoke test was
   explicitly recommended before submission rather than silently assumed
   to work.

---

## Phase 3 — Dashboard redesign from a reference image (4 prompts)

9. **Uploaded a reference screenshot of a target dashboard UI: "Make the
   UI of our project look like this, don't change functionality."** —
   This was an image-grounded prompt, not a text description — Claude
   had to match a real visual reference (layout, sidebar structure, card
   style, color language) rather than invent a design from scratch.
   Claude rebuilt the entire frontend to match it: sidebar navigation,
   top bar, stat tiles, paginated Decision Room cards, a Live Activity
   feed, dependency-free SVG charts for performance and decision
   breakdown, a System Health panel, and a Settings page — while
   preserving the exact same API calls, the same 3-second polling
   interval, and deriving every single displayed number from real
   backend data rather than any placeholder or fabricated metric.

10. **"The top-right profile/notification/settings icons don't do
    anything."** — A follow-up bug report after testing the redesigned
    UI live. Claude added working `onClick` handlers: settings and
    profile icons now navigate to the Settings page, and the
    notification icon opens a real dropdown populated from the last
    activity events in the live feed (not mock data).

11. **"Check the redesigned dashboard against the reference image again
    — does it actually match?"** — A second visual-verification round
    after the initial rebuild, to catch any drift between the delivered
    UI and the uploaded reference (spacing, tile arrangement, missing
    sections). Discrepancies found in this pass were corrected before
    moving to deployment.

12. **"Test every tab — Overview, Decision Room, Live Activity,
    Analytics, Discoveries, Evaluations, Published, Rejected,
    Deferred, Settings — and confirm none of them are empty shells."**
    — An explicit per-tab functional check requested after the redesign,
    to make sure the visual rebuild hadn't left any section
    disconnected from live data. Claude confirmed each tab's data source
    against the same `GET /api/agent/feed` response and fixed any tab
    found rendering stale or placeholder content.

---

## Phase 4 — Deployment (2 prompts, multi-step guided execution)

13. **"We need to deploy this live, and does it need to run forever or
    can it stop?"** — Claude explained the ~48h continuous-operation
    requirement implied by the spec ("new posts must appear without any
    additional prompts or API calls"), then added a multi-stage
    `Dockerfile` (builds the frontend and serves it from the same
    FastAPI process/port, so nothing extra needs to be deployed
    separately), a `Procfile` for buildpack-style hosts, and a
    `DB_FILE` / `DB_DIR` environment override so the SQLite memory file
    can live on a persistent volume and survive redeploys.

14. **"Completely free, zero cost."** — A hard constraint on the
    deployment recommendation. Claude recommended Render's free tier
    paired with an UptimeRobot health-check pinger (neither requires a
    card), and then walked through the full execution step by step for
    a non-technical user: account setup, pushing to GitHub, Docker
    auto-detection on Render, calling `/init` exactly once against the
    live URL, and configuring the pinger — including exact `curl`,
    PowerShell, and CMD command variants, and troubleshooting a
    reported `localhost` connection-refused screenshot mid-setup.

---

## Phase 5 — Final verification and regression fix (2 prompts, caught a real regression)

15. **"Final check — is there any error in our project? Check everything
    deeply."** — A deliberately broad, adversarial re-check requested
    right before submission, not a routine pass. Claude re-ran a full
    offline regression suite (the sandbox has no network to spin up a
    live server) and discovered that an intermediate zip re-upload
    during the Phase 3 UI-redesign work had silently *reverted* two
    earlier fixes — the `limit=200` feed bug from Phase 2 and the
    per-agent backlog jitter — back into the working copy. This meant
    the live Render deployment was still quietly running the buggy
    version despite both bugs having already been fixed once. Both
    fixes were re-applied and re-verified with synthetic 250+-decision
    simulations before repackaging, specifically to make sure the
    regression couldn't silently reoccur a third time.

16. **"Push it, give me the commands."** — Claude provided exact `git` /
    CMD commands, and then an alternate VS Code Source-Control-panel
    walkthrough, to get the corrected code back into the GitHub repo and
    trigger a Render redeploy — including a reminder to re-initialize
    the agent (`POST /api/agent/init`) immediately afterward, since a
    fresh container resets the SQLite memory to empty.

---

## What this documents

This was a genuinely iterative build: **16 distinct prompts across 5
phases**, each one a response to something concretely observed —
a 404 in real console logs, a metric that dropped when it shouldn't
have, an uploaded reference screenshot the UI had to visually match
(checked twice), a broken UI element found by clicking around, a
line-by-line diff against the actual API spec, and a regression caught
only by a deliberate "check everything again" pass right before
submission. Nothing here was a single one-shot generation — the
sequence above is the accurate, unedited order of that iteration, and
is offered as verification of the vibe-coding process for judging.
