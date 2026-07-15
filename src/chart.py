import json
from pathlib import Path

import matplotlib
import matplotlib.pyplot as plt

matplotlib.rcParams.update(
    {
        "font.family": "sans-serif",
        "font.size": 10,
        "axes.spines.top": False,
        "axes.spines.right": False,
        "figure.facecolor": "white",
        "axes.facecolor": "white",
    }
)

DATA = Path(__file__).parent.parent / "data"
OUT = Path(__file__).parent.parent / "fig"
OUT.mkdir(exist_ok=True)

INK = "#16150f"
MUTED = "#6b6960"
ACCENT = "#eb6834"  # matches the site's --series-after accent


def chart_ai_share():
    results = json.loads((DATA / "results.json").read_text())
    labels = ["Oct 2021-Sep 2022\n(pre-ChatGPT)", "Jul 2026\n(current)"]
    explicit = [
        results["archived"]["postings_with_explicit_ai"] / results["archived"]["total"] * 100,
        results["current"]["postings_with_explicit_ai"] / results["current"]["total"] * 100,
    ]
    either = [
        results["archived"]["postings_with_either"] / results["archived"]["total"] * 100,
        results["current"]["postings_with_either"] / results["current"]["total"] * 100,
    ]
    ns = [results["archived"]["total"], results["current"]["total"]]

    x = range(len(labels))
    width = 0.32

    fig, ax = plt.subplots(figsize=(5.4, 3.8))
    b1 = ax.bar([i - width / 2 for i in x], explicit, width, color=ACCENT, label="Explicit AI terms (solid, significant)")
    # Outline-only, matching the site: a secondary encoding (not just color)
    # for the noisier, non-significant automation bucket.
    b2 = ax.bar(
        [i + width / 2 for i in x], either, width,
        facecolor="none", edgecolor=MUTED, linewidth=1.5,
        label="AI or automation terms (outline, not significant)",
    )
    for bars, vals in ((b1, explicit), (b2, either)):
        for bar, v in zip(bars, vals):
            ax.text(bar.get_x() + bar.get_width() / 2, bar.get_height() + 0.3, f"{v:.0f}%", ha="center", va="bottom", fontsize=8.5, color=INK)
    ax.set_xticks(list(x))
    ax.set_xticklabels([f"{l}\n(n={n})" for l, n in zip(labels, ns)])
    ax.set_ylabel("% of postings")
    ax.set_ylim(0, max(either) * 1.6)
    ax.set_title("General PH job postings: a small but real rise in AI language", fontsize=10.5, loc="left")
    ax.legend(fontsize=8, loc="upper left", frameon=False)
    fig.tight_layout()
    fig.savefig(OUT / "chart_ai_share.png", dpi=200)
    plt.close(fig)


# Industry groups matching the sampled job categories (IT/software/media,
# marketing/consulting, finance, HR/admin/customer service, education,
# health), covering ~91% of the current-side sample by function. Summed
# into one series rather than plotted as 6 separate lines at wildly
# different scales, which would clutter more than it clarifies.
MATCHED_INDUSTRIES = [
    "Information and communication",
    "Financial and insurance activities",
    "Professional, scientific and technical activities",
    "Administrative and support service activities",
    "Education",
    "Human health and social work activities",
]


def chart_psa_trend():
    series = json.loads((DATA / "psa_employment.json").read_text())
    years = sorted(series["TOTAL"].keys())
    matched = [sum(series[m][y] for m in MATCHED_INDUSTRIES) / 1000 for y in years]

    fig, ax = plt.subplots(figsize=(5.4, 3.6))
    ax.plot(years, matched, marker="o", color=ACCENT, label="Matched-sector employment")
    ax.axvline(x="2022", color=INK, linestyle="--", linewidth=0.8, alpha=0.5)
    ax.text(
        years.index("2022"),
        min(matched) + (max(matched) - min(matched)) * 0.05,
        "ChatGPT\nlaunch",
        fontsize=8,
        color=INK,
        ha="left",
    )
    ax.set_ylabel("Employed persons (millions)")
    ax.set_title("PSA LFS: employment in the sampled sectors keeps rising", fontsize=10.5, loc="left")
    fig.tight_layout()
    fig.savefig(OUT / "chart_psa_trend.png", dpi=200)
    plt.close(fig)


if __name__ == "__main__":
    chart_ai_share()
    chart_psa_trend()
    print("wrote", OUT / "chart_ai_share.png", OUT / "chart_psa_trend.png")
