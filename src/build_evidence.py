import json
from pathlib import Path

from analyze import (
    AUTOMATION_PATTERNS,
    EXPLICIT_AI_PATTERNS,
    count_hits,
    job_text,
    strip_html,
)

ROOT = Path(__file__).parent.parent
DATA = ROOT / "data"
DOCS = ROOT / "docs"


def clean_term_name(pattern_str: str) -> str:
    return pattern_str.replace(r"\b", "").replace("\\", "")


def snippet_for(text: str, pattern, width: int = 90):
    m = pattern.search(text)
    if not m:
        return None
    start = max(0, m.start() - width)
    end = min(len(text), m.end() + width)
    s = text[start:end].strip()
    return ("..." if start > 0 else "") + s + ("..." if end < len(text) else "")


def build(jobs: list, era: str) -> list:
    out = []
    for j in jobs:
        text = strip_html(job_text(j))
        explicit = count_hits(text, EXPLICIT_AI_PATTERNS)
        automation = count_hits(text, AUTOMATION_PATTERNS)
        if not explicit and not automation:
            continue
        terms = []
        for pat in EXPLICIT_AI_PATTERNS:
            if pat.pattern in explicit:
                terms.append(
                    {
                        "term": clean_term_name(pat.pattern),
                        "bucket": "explicit",
                        "count": explicit[pat.pattern],
                        "snippet": snippet_for(text, pat),
                    }
                )
        for pat in AUTOMATION_PATTERNS:
            if pat.pattern in automation:
                terms.append(
                    {
                        "term": clean_term_name(pat.pattern),
                        "bucket": "automation",
                        "count": automation[pat.pattern],
                        "snippet": snippet_for(text, pat),
                    }
                )
        out.append(
            {
                "era": era,
                "title": j.get("name"),
                "company": (j.get("company") or {}).get("name"),
                "hasExplicit": bool(explicit),
                "terms": terms,
            }
        )
    return out


if __name__ == "__main__":
    archived = json.loads((DATA / "archived.json").read_text())
    current = json.loads((DATA / "current.json").read_text())

    result = build(archived, "archived") + build(current, "current")
    result.sort(key=lambda x: (x["era"] != "archived", not x["hasExplicit"], -sum(t["count"] for t in x["terms"])))

    (DATA / "ai_hits.json").write_text(json.dumps(result, indent=2))
    (DOCS / "ai_hits.js").write_text("const AI_HITS = " + json.dumps(result, indent=2) + ";\n")
    print(f"wrote {len(result)} rows to data/ai_hits.json and docs/ai_hits.js")
