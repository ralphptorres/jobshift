import json
import re
from pathlib import Path

DATA = Path(__file__).parent.parent / "data"

# Explicit AI terms: language that specifically names AI, not general automation
EXPLICIT_AI_TERMS = [
    "artificial intelligence",
    r"\bai\b",
    "genai",
    "generative ai",
    "chatgpt",
    "chatbot",
    "large language model",
    r"\bllm\b",
    "machine learning",
    "copilot",
    r"\bprompting\b",
    r"\bprompt engineering\b",
    r"\bai prompts?\b",
    r"\bprompt templates?\b",
    "ai tools",
    "ai-assisted",
    "ai-powered",
]

# Automation-adjacent terms: broader, and includes concepts (e.g. "marketing
# automation" platforms like Pardot/Iterable) that predate generative AI by
# over a decade. Reported separately so it doesn't inflate the AI-specific number.
AUTOMATION_TERMS = [
    "automation",
    "automated",
    r"\brpa\b",
    "robotic process automation",
]

EXPLICIT_AI_PATTERNS = [re.compile(t, re.I) for t in EXPLICIT_AI_TERMS]
AUTOMATION_PATTERNS = [re.compile(t, re.I) for t in AUTOMATION_TERMS]


def job_text(job: dict) -> str:
    parts = [
        job.get("name") or "",
        job.get("description") or "",
        job.get("qualifications") or "",
    ]
    skills = job.get("jobSdsSkills") or []
    parts.extend(s.get("name", "") for s in skills if isinstance(s, dict))
    return " ".join(parts)


def strip_html(text: str) -> str:
    return re.sub(r"<[^>]+>", " ", text)


def count_hits(text: str, patterns):
    hits = {}
    for pat in patterns:
        n = len(pat.findall(text))
        if n:
            hits[pat.pattern] = n
    return hits


def analyze(jobs: list, label: str):
    total = len(jobs)
    postings_with_explicit_ai = 0
    postings_with_either = 0
    explicit_hits_total = 0
    automation_hits_total = 0
    explicit_term_counts = {}
    automation_term_counts = {}
    examples = []
    for j in jobs:
        text = strip_html(job_text(j))
        explicit_hits = count_hits(text, EXPLICIT_AI_PATTERNS)
        automation_hits = count_hits(text, AUTOMATION_PATTERNS)
        if explicit_hits:
            postings_with_explicit_ai += 1
            for term, n in explicit_hits.items():
                explicit_term_counts[term] = explicit_term_counts.get(term, 0) + n
                explicit_hits_total += n
        if automation_hits:
            for term, n in automation_hits.items():
                automation_term_counts[term] = automation_term_counts.get(term, 0) + n
                automation_hits_total += n
        if explicit_hits or automation_hits:
            postings_with_either += 1
            examples.append((j.get("name"), j.get("company", {}).get("name"), {**explicit_hits, **automation_hits}))

    print(f"\n=== {label} ({total} postings) ===")
    print(f"postings mentioning explicit AI terms: {postings_with_explicit_ai} ({postings_with_explicit_ai/total:.0%})")
    print(f"postings mentioning AI or automation terms: {postings_with_either} ({postings_with_either/total:.0%})")
    print("explicit AI terms:", dict(sorted(explicit_term_counts.items(), key=lambda x: -x[1])))
    print("automation terms:", dict(sorted(automation_term_counts.items(), key=lambda x: -x[1])))
    for name, company, hits in examples[:8]:
        print(f"  - {name} @ {company}: {hits}")
    return {
        "total": total,
        "postings_with_explicit_ai": postings_with_explicit_ai,
        "postings_with_either": postings_with_either,
        "explicit_hits_total": explicit_hits_total,
        "automation_hits_total": automation_hits_total,
        "explicit_term_counts": explicit_term_counts,
        "automation_term_counts": automation_term_counts,
    }


if __name__ == "__main__":
    current = json.loads((DATA / "current.json").read_text())
    archived = json.loads((DATA / "archived.json").read_text())

    r_archived = analyze(archived, "archived (Oct 2021 - Sep 2022, pre-ChatGPT)")
    r_current = analyze(current, "current (Jul 2026)")

    (DATA / "results.json").write_text(
        json.dumps({"archived": r_archived, "current": r_current}, indent=2)
    )
