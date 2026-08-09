from __future__ import annotations
from dataclasses import dataclass
from enum import Enum
from .discovery import CandidateItem
from .persona import Persona


class Verdict(str, Enum):
    PUBLISH = "PUBLISH"
    REJECT = "REJECT"
    DEFER = "DEFER"


@dataclass
class Evaluation:
    verdict: Verdict
    rationale: str
    scores: dict[str, float]


TECH_TERMS = [
    # generic AI/ML vocabulary
    "ai", "artificial intelligence", "machine learning", "deep learning",
    "neural network", "llm", "large language model", "generative ai",
    "agent", "autonomous agent", "model", "chatbot",
    # robotics / hardware / semiconductors
    "robot", "robotics", "automation", "chip", "semiconductor", "silicon",
    "gpu", "processor", "quantum", "hardware",
    # security
    "security", "cybersecurity", "cyber", "vulnerability", "exploit",
    "breach", "encryption", "malware", "patch",
    # dev tooling / open source
    "open source", "open-source", "developer", "sdk", "api", "framework", "github",
    # research
    "research lab", "benchmark", "dataset", "algorithm",
    # widely recognized AI companies/products -- real headlines about actual
    # AI news very often name these rather than spelling out "artificial
    # intelligence"; a keyword list that misses them would flag genuine AI
    # news (e.g. "Introducing Gemini 3.5") as off-topic.
    "openai", "anthropic", "deepmind", "google ai", "meta ai", "nvidia",
    "gemini", "claude", "gpt", "chatgpt", "copilot", "llama", "mistral",
    "hugging face", "huggingface",
]
# Backward-compatible alias (older code/tests may reference the old name).
AI_TERMS = TECH_TERMS

# Sources that reach the evaluator through real discovery (live RSS,
# the demo fallback, or the time-gated editorial backlog) are already
# curated to be AI/tech content by construction -- that's the whole
# point of choosing those feeds. Ad-hoc/test-constructed candidates use
# CandidateItem's default source ("unknown"), so this only ever applies
# to genuinely discovered content, never to test fixtures or synthetic
# items with no declared source.
CURATED_SOURCE_CREDIT = 0.12


def _words(text: str) -> list[str]:
    return [w for w in text.lower().replace("-", " ").split() if len(w) > 2]


class EditorialEvaluator:
    """Deterministic, transparent 0-100 (0.0-1.0) editorial scoring engine.

    Combines persona fit (domain / interests / topics-to-avoid), recency,
    source quality, impact and duplicate risk into a single, explainable
    verdict. No randomness; every score and the resulting rationale are
    derived directly from the candidate + persona + duplicate lookup, so
    the same inputs always produce the same decision.
    """

    def evaluate(self, item: CandidateItem, persona: Persona, duplicate=None) -> Evaluation:
        is_duplicate = duplicate is not None
        text = f"{item.title} {item.summary}".lower()

        # --- topics-to-avoid is a hard editorial guardrail, checked first ---
        avoided = next((t for t in persona.topics_to_avoid if t.lower() in text), None)

        domain_words = [w for w in _words(persona.domain) if w not in ("and", "the")]
        domain_hits = sum(w in text for w in domain_words)
        ai_hits = sum(term in text for term in TECH_TERMS)
        interest_hits = sum(1 for interest in persona.interests if interest.lower() in text)
        curated_source = item.source != "unknown"

        # Base relevance starts low (genuinely off-topic content should
        # score low, not "borderline") and rises with real signal. A small
        # flat credit applies when the item came from a curated AI/tech
        # source (see CURATED_SOURCE_CREDIT above) -- on its own this still
        # isn't enough to clear the publish bar, so genuinely off-topic
        # curated items (a stray "local sports league" backlog entry, say)
        # still get rejected; it just means real AI/tech news that happens
        # to name a product ("Gemini") rather than spell out "AI" isn't
        # penalized for not matching a keyword list.
        relevance = (
            0.25
            + (CURATED_SOURCE_CREDIT if curated_source else 0.0)
            + 0.18 * min(domain_hits, 2)
            + 0.08 * min(ai_hits, 3)
            + 0.10 * min(interest_hits, 3)
        )
        relevance = max(0.0, min(1.0, relevance))

        novelty = 0.05 if is_duplicate else 0.88
        recency = 0.95 if item.current else 0.45
        persona_fit = max(0.0, min(1.0, relevance + 0.05 * min(interest_hits, 2)))
        source_quality = max(0.0, min(1.0, item.source_quality))
        impact = max(0.0, min(1.0, item.impact))
        duplicate_risk = 0.95 if is_duplicate else 0.04

        scores = {
            "relevance": round(relevance, 2),
            "novelty": round(novelty, 2),
            "recency": round(recency, 2),
            "personaFit": round(persona_fit, 2),
            "sourceQuality": round(source_quality, 2),
            "impact": round(impact, 2),
            "duplicateRisk": round(duplicate_risk, 2),
        }

        if avoided:
            verdict = Verdict.REJECT
            reason = f"Rejected because the topic touches '{avoided}', which the persona's editorial principles explicitly avoid."
        elif is_duplicate:
            verdict = Verdict.REJECT
            reason = (
                f"Rejected because editorial memory already covers a substantially similar topic: "
                f"\"{duplicate.title}\" (discovered {duplicate.discovered_at.date().isoformat()})."
            )
        elif source_quality < 0.35:
            verdict = Verdict.REJECT
            reason = "Rejected because the source quality is too weak to support publication."
        elif relevance < 0.45:
            verdict = Verdict.REJECT
            reason = f"Rejected because the topic has weak fit with the {persona.domain} persona."
        elif source_quality < 0.60 or impact < 0.40:
            verdict = Verdict.DEFER
            reason = "Deferred because the topic is relevant but currently under-evidenced (weaker source quality or impact) — holding for stronger confirmation."
        else:
            verdict = Verdict.PUBLISH
            recency_note = (
                "it is a current, active development" if item.current
                else "it remains materially relevant despite not being brand-new"
            )
            reason = (
                f"Selected because it fits the {persona.domain} persona "
                f"(relevance {scores['relevance']:.2f}, persona fit {scores['personaFit']:.2f}); "
                f"relevant now because {recency_note} (recency {scores['recency']:.2f}); "
                f"cleared the bar over other candidates on source quality "
                f"({scores['sourceQuality']:.2f}) and impact ({scores['impact']:.2f}); "
                f"and editorial memory found no prior coverage of this topic "
                f"(duplicate risk {scores['duplicateRisk']:.2f})."
            )

        return Evaluation(verdict, reason, scores)


Evaluator = EditorialEvaluator
