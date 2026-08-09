from __future__ import annotations
import asyncio, json
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
from app.agent.discovery import CandidateItem
from app.agent.evaluator import EditorialEvaluator, Verdict
from app.agent.persona import Persona
from app.agent.writer import write_post
from app.config import settings
from app.models.schemas import EditorialDecisionRecord, SourceRecord
from app.storage.database import database, utc_now, _dt

RSS_FEEDS = [
    ("OpenAI News", "https://openai.com/news/rss.xml"),
    ("arXiv AI Papers", "http://export.arxiv.org/rss/cs.AI"),
    ("DeepMind Blog", "https://deepmind.google/blog/feed/basic/"),
    ("Hugging Face Blog", "https://huggingface.co/blog/feed.xml"),
    ("TechCrunch AI", "https://techcrunch.com/category/artificial-intelligence/feed/"),
]
DEMO_FILE = Path(__file__).resolve().parents[2] / "data" / "demo_sources.json"
BACKLOG_FILE = Path(__file__).resolve().parents[2] / "data" / "topic_backlog.json"


def _recent(pub_date: str | None) -> bool:
    """An item counts as current if it has no date (assume fresh) or is <14 days old."""
    if not pub_date:
        return True
    try:
        dt = parsedate_to_datetime(pub_date)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return (datetime.now(timezone.utc) - dt).days <= 14
    except (TypeError, ValueError):
        return True


def fetch_feed(label: str, url: str):
    """Fetch and normalize one RSS source. Any failure here is isolated —
    it returns an empty list instead of raising, so one broken source
    can never take down the discovery step or the autonomous loop."""
    try:
        req = Request(url, headers={"User-Agent": "AutonomousAI-Creator/1.0"})
        with urlopen(req, timeout=6) as response:
            root = ET.fromstring(response.read())
        result = []
        for item in root.findall(".//item")[:10]:
            title = item.findtext("title")
            link = item.findtext("link")
            desc = item.findtext("description") or ""
            pub = item.findtext("pubDate")
            if title and link:
                result.append(CandidateItem(
                    title=title.strip(), url=link.strip(), summary=desc.strip(),
                    source_quality=0.82, impact=0.65, current=_recent(pub),
                    source=label, published_at=pub,
                ))
        return result
    except Exception as exc:
        print(f"[discovery] RSS source '{label}' unavailable, skipping: {exc}")
        return []


def demo_candidates():
    try:
        data = json.loads(DEMO_FILE.read_text(encoding="utf-8"))
        return [
            CandidateItem(
                title=x["title"], url=x["url"], summary=x["description"],
                source_quality=x.get("source_quality", 0.7), impact=x.get("impact", 0.5),
                current=x.get("current", True), source="demo-fallback",
            )
            for x in data
        ]
    except Exception as exc:
        print(f"[discovery] demo fallback data unavailable: {exc}")
        return []


def backlog_candidates(elapsed_minutes: float | None):
    """Time-gated long-tail topic pool.

    Live RSS coverage depends on external feeds actually publishing new
    items during the ~48h evaluation window, which isn't guaranteed. This
    pool guarantees a steady trickle of *new* topics unlocking over time
    (via `release_after_minutes`) even with zero network access, so the
    agent keeps discovering and publishing across the full window instead
    of exhausting a small fixed demo set in its first few cycles.

    `elapsed_minutes=None` (used by direct/unit-test callers that don't
    pass agent age) unlocks nothing, matching pre-existing demo-only
    behavior. Newest-unlocked items are returned first so they survive
    the per-cycle candidate cap even once many older items have unlocked.
    """
    if elapsed_minutes is None:
        return []
    try:
        data = json.loads(BACKLOG_FILE.read_text(encoding="utf-8"))
    except Exception as exc:
        print(f"[discovery] topic backlog unavailable: {exc}")
        return []
    unlocked = [x for x in data if x.get("release_after_minutes", 0) <= elapsed_minutes]
    unlocked.sort(key=lambda x: x.get("release_after_minutes", 0), reverse=True)
    return [
        CandidateItem(
            title=x["title"], url=x["url"], summary=x["description"],
            source_quality=x.get("source_quality", 0.7), impact=x.get("impact", 0.5),
            current=x.get("current", True), source="editorial-backlog",
        )
        for x in unlocked
    ]


def discover(persona: Persona, elapsed_minutes: float | None = None, max_total: int | None = None):
    """Discover candidate topics. Live RSS sources are tried first; each
    source failure is isolated (see fetch_feed). Time-gated backlog topics
    (see `backlog_candidates`) are appended next so new material keeps
    surfacing over the full evaluation window. If nothing live or unlocked
    is available yet, fall back to deterministic local demo data so the
    agent and demo always keep working.

    When `max_total` is given, a portion of the cap is always reserved for
    backlog candidates. Live RSS feeds routinely return far more items
    than the cycle cap on their own (5 feeds x ~10 items each), and those
    items barely change between 10-second cycles — without a reservation,
    a prolific but mostly-already-seen live batch would consume the whole
    cap every cycle and the backlog's guaranteed-new content would never
    actually get evaluated, no matter how long it had been unlocked.
    """
    live = []
    for label, url in RSS_FEEDS:
        live.extend(fetch_feed(label, url))
    backlog = backlog_candidates(elapsed_minutes)
    if not live and not backlog:
        return demo_candidates()
    if max_total is None:
        return live + backlog
    backlog_slots = min(len(backlog), max(max_total // 2, 5))
    live_slots = max(max_total - backlog_slots, 0)
    return live[:live_slots] + backlog[:backlog_slots]


async def run_cycle(agent_id: str):
    row = database.get_agent(agent_id)
    if not row:
        return
    persona = database.get_persona(agent_id) or Persona(row["name"], row["domain"])

    elapsed_minutes = None
    try:
        elapsed_minutes = (utc_now() - _dt(row["created_at"])).total_seconds() / 60
    except (KeyError, TypeError, ValueError):
        elapsed_minutes = None

    try:
        candidates = discover(persona, elapsed_minutes, settings.max_candidates_per_cycle)
    except Exception as exc:
        # Discovery itself must never kill the loop.
        print(f"[cycle] discovery failed entirely, skipping cycle: {exc}")
        candidates = []
    if not candidates:
        return

    evaluator = EditorialEvaluator()
    for item in candidates[: settings.max_candidates_per_cycle]:
        try:
            duplicate = database.find_duplicate_topic(
                agent_id, item.title, threshold=settings.duplicate_similarity_threshold
            )
            topic = database.create_topic(
                agent_id, item.title, item.summary, item.url,
                duplicate_of=duplicate.id if duplicate else None,
            )
            database.add_activity(agent_id, "discovered", item.title)
            database.add_activity(agent_id, "evaluating", item.title)

            evaluation = evaluator.evaluate(item, persona, duplicate)
            database.save_source(SourceRecord(
                id=f"src-{topic.id}", topic_id=topic.id, url=item.url, label=item.source,
                quality=item.source_quality, discovered_at=utc_now()))
            decision = EditorialDecisionRecord(
                id=f"dec-{topic.id}", agent_id=agent_id, topic_id=topic.id,
                decision=evaluation.verdict.value, rationale=evaluation.rationale,
                scores=evaluation.scores, created_at=utc_now())
            database.save_decision(decision)
            database.add_activity(
                agent_id,
                "accepted" if evaluation.verdict is Verdict.PUBLISH else evaluation.verdict.value.lower(),
                item.title,
            )

            if evaluation.verdict is Verdict.PUBLISH:
                post = write_post(item, evaluation, persona)
                database.save_post(agent_id, post, topic.id)
                database.add_activity(agent_id, "published", item.title)
                database.add_activity(agent_id, "memory_updated", item.title)
        except Exception as exc:
            # One malformed candidate must never abort the rest of the cycle.
            print(f"[cycle] failed to process candidate '{getattr(item, 'title', '?')}': {exc}")
            continue


async def autonomous_cycle(agent_id: str):
    """Run one editorial cycle every CYCLE_INTERVAL_SECONDS until the agent is paused."""
    while True:
        row = database.get_agent(agent_id)
        if not row or not row["active"]:
            return
        try:
            await run_cycle(agent_id)
        except Exception as exc:
            print(f"[cycle] autonomous cycle error (recovering): {exc}")
        await asyncio.sleep(settings.cycle_interval_seconds)
