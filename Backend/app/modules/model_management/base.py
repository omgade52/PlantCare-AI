from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Dict, List

import torch


@dataclass(frozen=True)
class ClassPrediction:
    class_id: str
    confidence: float


class BaseDiseaseClassifier(ABC):
    """Interface for replaceable plant disease classification models."""

    @abstractmethod
    def load(self) -> None:
        """Load model weights and class metadata into memory."""

    @abstractmethod
    def predict(self, input_tensor: torch.Tensor, top_k: int = 3) -> List[ClassPrediction]:
        """Run inference on a preprocessed (1, C, H, W) tensor and return top-k predictions."""

    @abstractmethod
    def metadata(self) -> Dict[str, Any]:
        """Return model metadata (name, version, device, num_classes, etc.)."""
