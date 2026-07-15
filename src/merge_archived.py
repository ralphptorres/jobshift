import json
from pathlib import Path

DATA = Path(__file__).parent.parent / "data"


def main():
    existing = json.loads((DATA / "archived.json").read_text())
    detail = json.loads((DATA / "archived_detail.json").read_text())
    merged = {j["id"]: j for j in detail}
    merged.update({j["id"]: j for j in existing})
    (DATA / "archived.json").write_text(json.dumps(list(merged.values()), indent=2))


if __name__ == "__main__":
    main()
