import json
from functools import lru_cache
from pathlib import Path
from typing import Any

_MAP_PATH = Path(__file__).resolve().parent.parent / "mitre_map.json"


@lru_cache(maxsize=1)
def load_mitre_map() -> dict[str, Any]:
    with _MAP_PATH.open(encoding="utf-8") as fh:
        return json.load(fh)


def rules_by_technique() -> tuple[dict[int, dict[str, Any]], list[dict[str, Any]]]:
    data = load_mitre_map()
    rules = data.get("rules", [])
    by_rule: dict[int, dict[str, Any]] = {}
    for entry in rules:
        rule_id = int(entry["rule_id"])
        by_rule[rule_id] = entry
    return by_rule, rules
