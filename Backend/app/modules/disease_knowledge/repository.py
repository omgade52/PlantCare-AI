from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional


class DiseaseKnowledgeRepository(ABC):
    """Interface for retrieving verified plant disease knowledge records."""

    @abstractmethod
    def get_by_class_id(self, class_id: str) -> Optional[Dict[str, Any]]:
        """Retrieve a single verified record by model class ID."""

    @abstractmethod
    def list_all(
        self,
        plant: Optional[str] = None,
        is_healthy: Optional[bool] = None,
    ) -> List[Dict[str, Any]]:
        """List all verified disease records, with optional filters."""

    @abstractmethod
    def count(self) -> int:
        """Return total number of verified records."""
