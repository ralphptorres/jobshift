import json
from pathlib import Path

import requests

UA = "Mozilla/5.0 (research; contact mail@ralphptorr.es)"
OUT = Path(__file__).parent.parent / "data"
OUT.mkdir(exist_ok=True)

# openstat.psa.gov.ph, not psa.gov.ph directly: the main site's Cloudflare
# gate blocks scripted access, this subdomain doesn't.
TABLE_URL = "https://openstat.psa.gov.ph/PXWeb/api/v1/en/DB/1B/LFS/0101B3FEMP2.px"

# Major Industry Group (2009 PSIC) codes matching the sampled job categories:
# IT/software/media -> Information and communication; marketing/consulting ->
# Professional/scientific/technical; accounting/finance -> Financial and
# insurance; HR/admin/customer service -> Administrative and support;
# education -> Education; health -> Human health and social work. TOTAL kept
# as light context, not the headline comparison.
INDUSTRIES = {
    "0": "TOTAL",
    "14": "Information and communication",
    "15": "Financial and insurance activities",
    "17": "Professional, scientific and technical activities",
    "18": "Administrative and support service activities",
    "20": "Education",
    "21": "Human health and social work activities",
}

# Year codes 6..14 -> 2018..2026 (annual = Month code "12")
YEARS = {str(i): str(2012 + i) for i in range(6, 15)}

QUERY = {
    "query": [
        {"code": "Year", "selection": {"filter": "item", "values": list(YEARS.keys())}},
        {"code": "Month", "selection": {"filter": "item", "values": ["12"]}},
        {
            "code": "Major Industry Group (2009 PSIC Code)",
            "selection": {"filter": "item", "values": list(INDUSTRIES.keys())},
        },
    ],
    "response": {"format": "json"},
}


def fetch():
    r = requests.post(TABLE_URL, json=QUERY, headers={"User-Agent": UA}, timeout=30)
    r.raise_for_status()
    return json.loads(r.content.decode("utf-8-sig"))


if __name__ == "__main__":
    raw = fetch()
    series = {name: {} for name in INDUSTRIES.values()}
    for row in raw["data"]:
        year_code, _month_code, industry_code = row["key"]
        value = row["values"][0]
        if not value or not any(c.isdigit() for c in value):
            continue
        year = YEARS[year_code]
        industry = INDUSTRIES[industry_code]
        series[industry][year] = float(value)  # thousands of persons

    (OUT / "psa_employment.json").write_text(json.dumps(series, indent=2))
    for name, vals in series.items():
        print(name)
        for y, v in sorted(vals.items()):
            print(f"  {y}: {v:,.0f}k")
