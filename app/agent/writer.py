from __future__ import annotations
import hashlib
from datetime import datetime, timezone
from uuid import uuid4
from .discovery import CandidateItem
from .evaluator import Evaluation
from .persona import Persona
from app.models.schemas import Post

# Distinct editorial "angles" the persona can take on a story. Selection is
# deterministic (hashed off the topic + persona, not random) so the same
# topic always gets the same take, but different topics genuinely read
# differently instead of falling out of one template.
_ANGLES = [
    ("risk", "What stands out here is the risk surface this opens up. {domain} teams "
             "should be asking what happens under adversarial conditions, not just the happy path."),
    ("opportunity", "The more interesting story is what this unlocks. If it holds up outside "
                     "the initial writeup, it's a real lever for teams working in {domain}."),
    ("skeptical", "Worth watching, but I'd hold off on strong conclusions. Claims like this "
                  "have a way of looking different once independent teams try to reproduce them."),
    ("practical", "The headline is less interesting than the implementation details. What "
                  "actually matters for {domain} practitioners is whether this is reproducible "
                  "and cheap enough to adopt, not the announcement itself."),
    ("systemic", "This is one data point in a pattern I've been tracking in {domain} — "
                 "individually small, but the trend line is what deserves attention."),
]


def _pick_angle(item: CandidateItem, persona: Persona) -> tuple[str, str]:
    digest = hashlib.sha256(f"{persona.name}:{item.title}".encode("utf-8")).hexdigest()
    idx = int(digest, 16) % len(_ANGLES)
    return _ANGLES[idx]


def write_post(item: CandidateItem, evaluation: Evaluation, persona: Persona) -> Post:
    """Deterministic local content generation (no external LLM required).

    If ANTHROPIC_API_KEY were provided, this is the seam where a real model
    call would slot in; the fallback below keeps the demo fully functional
    without any external dependency or key. Content still varies by topic
    and persona (via `_pick_angle` and the persona's own principles/interests)
    so the voice reads as an actual editorial take rather than one fixed
    template restated with a different headline.
    """
    tone = persona.tone or "measured and direct"
    style_note = f" Written in a {persona.writing_style} style." if persona.writing_style else ""

    _, angle_text = _pick_angle(item, persona)
    take = angle_text.format(domain=persona.domain)

    matched_interest = next(
        (i for i in persona.interests if i.lower() in f"{item.title} {item.summary}".lower()),
        None,
    )
    interest_line = (
        f" This lines up with a beat I follow closely: {matched_interest}."
        if matched_interest else ""
    )
    principle_line = (
        f" Editorial principle applied here: {persona.principles[0].rstrip('.')}."
        if persona.principles else ""
    )

    text = (
        f"{item.title}\n\n"
        f"{take}{interest_line}\n\n"
        f"Source: {item.source or 'reported source'}.{style_note}{principle_line}\n"
        f"— {persona.name}, on {tone} terms."
    )
    return Post(
        id=str(uuid4()),
        created_at=datetime.now(timezone.utc),
        text=text,
        rationale=evaluation.rationale,
        sources=[item.url] if item.url else [],
    )


class Writer:
    def write(self, item, evaluation, persona):
        return write_post(item, evaluation, persona)
