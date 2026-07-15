import json
import re
import time
from pathlib import Path

import requests

UA = "Mozilla/5.0 (research; contact mail@ralphptorr.es)"
OUT = Path(__file__).parent.parent / "data"
OUT.mkdir(exist_ok=True)

SEARCH_TERMS = [
    "marketing",
    "retail",
    "logistics",
    "human-resources",
    "hospital",
    "education",
    "real-estate",
    "it-and-software",
    "financial-services",
    "e-commerce",
    "media",
    "automotive",
    "food-beverages",
    "government-organization",
    "consumer-electronics",
    "management-consulting",
    "online-marketing",
    "architecture-and-engineering",
    "e-learning",
    "graphic-design-web-design",
    "health-fitness",
    "information-technology-it",
    "internet",
    "investment-management-hedge-fund-private-equity",
    "life-insurance",
    "non-profit-volunteering",
    "online-retail",
    "pharmaceutical",
    "professional-and-administrative-services",
    "public-relations-pr",
    "telecommunications",
]

# (url, era_label) pairs found via wayback CDX search, pre-ChatGPT (launched Nov 30 2022)
ARCHIVED_PAGES = [
    "https://web.archive.org/web/20211128023742/https://www.kalibrr.com/job-board/te/marketing-advertising-sales",
    "https://web.archive.org/web/20220124044647/https://www.kalibrr.com/job-board/te/retail",
    "https://web.archive.org/web/20220924201538/https://www.kalibrr.com/job-board/te/logistics",
    "https://web.archive.org/web/20211207021657/https://www.kalibrr.com/job-board/te/human-resources-hr",
    "https://web.archive.org/web/20211206195822/https://www.kalibrr.com/job-board/te/hospital-health-care",
    "https://web.archive.org/web/20211207032139/https://www.kalibrr.com/job-board/te/education-management",
    "https://web.archive.org/web/20211206202734/https://www.kalibrr.com/job-board/te/real-estate-mortgage",
    "https://web.archive.org/web/20211207031104/https://www.kalibrr.com/job-board/te/it-and-software",
    "https://web.archive.org/web/20211128015818/https://www.kalibrr.com/job-board/te/financial-services",
    "https://web.archive.org/web/20211128021731/https://www.kalibrr.com/job-board/te/e-commerce",
    "https://web.archive.org/web/20211207022540/https://www.kalibrr.com/job-board/te/media",
    "https://web.archive.org/web/20211128025239/https://www.kalibrr.com/job-board/te/automotive",
    "https://web.archive.org/web/20211206194527/https://www.kalibrr.com/job-board/te/food-beverages",
    "https://web.archive.org/web/20211017010843/https://www.kalibrr.com/job-board/te/government-organization",
    "https://web.archive.org/web/20211206201048/https://www.kalibrr.com/job-board/te/consumer-electronics",
    "https://web.archive.org/web/20211028120720/https://www.kalibrr.com/job-board/te/management-consulting",
    "https://web.archive.org/web/20211128020729/https://www.kalibrr.com/job-board/te/online-marketing",
]

# Kalibrr job-board search results are polluted by a few high-volume BPO/call-center
# recruiting agencies that cross-post the same generic ads under unrelated category
# tabs (e.g. "marketing", "hospital"). These aren't genuine postings for that sector,
# so they're excluded to keep the general-sector sample honest.
EXCLUDE_COMPANIES = {
    "Aces Call Center Jobs Inc.",
    "Transcom Worldwide",
    "CLEAR Corporate Solutions",
}

# Individual postings excluded on a case-by-case basis: not a spam agency
# overall, but this specific posting is an explicit BPO/call-center role
# that happened to surface under an unrelated category tab.
EXCLUDE_JOB_IDS = {
    177569,  # "Travel Reservation Specialist | BPO" @ Metacom BPO Solutions
}


def is_excluded(job: dict) -> bool:
    if job.get("id") in EXCLUDE_JOB_IDS:
        return True
    return (job.get("company", {}).get("name") or "").strip() in EXCLUDE_COMPANIES

NEXT_DATA_RE = re.compile(
    r'__NEXT_DATA__" type="application/json">(.*?)</script>', re.S
)


def extract_jobs(html: str):
    m = NEXT_DATA_RE.search(html)
    if not m:
        return []
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return []
    pp = data.get("props", {}).get("pageProps", {})
    return pp.get("jobs") or []


def fetch(url: str) -> str:
    r = requests.get(url, headers={"User-Agent": UA}, timeout=30)
    r.raise_for_status()
    return r.text


def scrape_current():
    all_jobs = {}
    for term in SEARCH_TERMS:
        for page in (1, 2, 3):
            url = f"https://www.kalibrr.com/job-board/te/{term}/{page}"
            try:
                html = fetch(url)
            except requests.RequestException as e:
                print("skip", url, e)
                continue
            jobs = extract_jobs(html)
            print(term, page, "->", len(jobs), "jobs")
            for j in jobs:
                if not is_excluded(j):
                    all_jobs[j["id"]] = j
            if len(jobs) < 15:
                break
            time.sleep(1)
    return list(all_jobs.values())


def scrape_archived():
    all_jobs = {}
    for url in ARCHIVED_PAGES:
        try:
            html = fetch(url)
        except requests.RequestException as e:
            print("skip", url, e)
            continue
        jobs = extract_jobs(html)
        print(url, "->", len(jobs), "jobs")
        for j in jobs:
            if not is_excluded(j):
                all_jobs[j["id"]] = j
        time.sleep(1)
    return list(all_jobs.values())


if __name__ == "__main__":
    current = scrape_current()
    (OUT / "current.json").write_text(json.dumps(current, indent=2))
    print(f"current: {len(current)} unique jobs")

    archived = scrape_archived()
    (OUT / "archived.json").write_text(json.dumps(archived, indent=2))
    print(f"archived: {len(archived)} unique jobs")
