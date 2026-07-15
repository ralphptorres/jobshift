import asyncio
import json
import re
import time
from pathlib import Path

import aiohttp

UA = "Mozilla/5.0 (research; contact mail@ralphptorr.es)"
DATA = Path(__file__).parent.parent / "data"
CONCURRENCY = 5
CDX_URL = (
    "http://web.archive.org/cdx/search/cdx"
    "?url=kalibrr.com/c/&matchType=prefix&output=json"
    "&from=2021&to=2022-11&filter=statuscode:200&collapse=urlkey&limit=10000"
)

NEXT_DATA_RE = re.compile(r'__NEXT_DATA__" type="application/json">(.*?)</script>', re.S)
DETAIL_PATH_RE = re.compile(r"/c/[^/]+/jobs/\d+/")

# Same exclusion list as scrape.py — kept in sync manually since this is a
# one-off supplementary pull, not part of the regular pipeline.
EXCLUDE_COMPANIES = {
    "Aces Call Center Jobs Inc.",
    "Transcom Worldwide",
    "CLEAR Corporate Solutions",
}


def extract_job(html: str):
    m = NEXT_DATA_RE.search(html)
    if not m:
        return None
    try:
        data = json.loads(m.group(1))
    except json.JSONDecodeError:
        return None
    pp = data.get("props", {}).get("pageProps", {})
    return pp.get("job")


async def fetch_cdx_candidates(session):
    async with session.get(CDX_URL, timeout=aiohttp.ClientTimeout(total=60)) as r:
        rows = await r.json()
    candidates = []
    for row in rows[1:]:
        ts, orig = row[1], row[2]
        if "?" in orig or not DETAIL_PATH_RE.search(orig):
            continue
        # prioritize Oct-Dec 2021: earlier months predate Kalibrr's Next.js
        # migration and won't have embedded data (empirically verified)
        if ts[:6] not in ("202110", "202111", "202112"):
            continue
        candidates.append((ts, orig))
    return candidates


async def fetch_one(session, sem, ts, orig):
    url = f"https://web.archive.org/web/{ts}/{orig}"
    async with sem:
        for attempt in range(3):
            try:
                async with session.get(url, timeout=aiohttp.ClientTimeout(total=25)) as r:
                    if r.status == 429 or r.status >= 500:
                        await asyncio.sleep(2 * (attempt + 1))
                        continue
                    if r.status != 200:
                        return None
                    html = await r.text()
                    return extract_job(html)
            except Exception:
                await asyncio.sleep(1 * (attempt + 1))
    return None


async def main():
    connector = aiohttp.TCPConnector(limit=CONCURRENCY)
    async with aiohttp.ClientSession(headers={"User-Agent": UA}, connector=connector) as session:
        candidates = await fetch_cdx_candidates(session)
        print(f"{len(candidates)} candidate detail pages (Oct-Dec 2021)")

        sem = asyncio.Semaphore(CONCURRENCY)
        t0 = time.time()
        tasks = [fetch_one(session, sem, ts, orig) for ts, orig in candidates]
        results = []
        done = 0
        for coro in asyncio.as_completed(tasks):
            job = await coro
            done += 1
            if done % 50 == 0:
                print(f"  {done}/{len(candidates)} fetched, {time.time()-t0:.0f}s elapsed")
            if job:
                results.append(job)

    print(f"fetched {len(results)} jobs with embedded data out of {len(candidates)} candidates")

    by_id = {}
    excluded_company = 0
    excluded_country = 0
    for job in results:
        company = (job.get("company", {}).get("name") or "").strip()
        if company in EXCLUDE_COMPANIES:
            excluded_company += 1
            continue
        # Kalibrr also serves Indonesia (kalibrr.id); job-permalink pages
        # aren't geo-scoped the way category search pages are, so this
        # pull needs an explicit country filter to stay PH-only.
        gl = job.get("googleLocation") or {}
        country = (gl.get("addressComponents") or {}).get("country")
        if country != "Philippines":
            excluded_country += 1
            continue
        by_id[job["id"]] = job
    print(
        f"{len(by_id)} unique PH jobs after dedup, "
        f"{excluded_company} excluded (spam agencies), {excluded_country} excluded (non-PH)"
    )

    (DATA / "archived_detail.json").write_text(json.dumps(list(by_id.values()), indent=2))


if __name__ == "__main__":
    asyncio.run(main())
