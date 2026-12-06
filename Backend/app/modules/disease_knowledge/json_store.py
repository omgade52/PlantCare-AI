import json
from pathlib import Path
from typing import Any, Dict, List, Optional

from .repository import DiseaseKnowledgeRepository


class JsonDiseaseKnowledgeStore(DiseaseKnowledgeRepository):
    """Versioned JSON-backed repository for verified disease knowledge."""

    def __init__(self, json_path: Path):
        if not json_path.exists():
            raise FileNotFoundError(f"Disease knowledge file not found at: {json_path}")

        with open(json_path, "r", encoding="utf-8") as f:
            records: List[Dict[str, Any]] = json.load(f)

        self._records: List[Dict[str, Any]] = records
        self._by_id: Dict[str, Dict[str, Any]] = {rec["id"]: rec for rec in records}

    def get_by_class_id(self, class_id: str) -> Optional[Dict[str, Any]]:
        record = self._by_id.get(class_id)
        return dict(record) if record is not None else None

    def list_all(
        self,
        plant: Optional[str] = None,
        is_healthy: Optional[bool] = None,
    ) -> List[Dict[str, Any]]:
        results = self._records
        if plant:
            plant_lower = plant.strip().lower()
            results = [r for r in results if plant_lower in r.get("plant", "").lower()]
        if is_healthy is not None:
            results = [r for r in results if r.get("is_healthy") is is_healthy]
        return [dict(r) for r in results]

    def count(self) -> int:
        return len(self._records)
