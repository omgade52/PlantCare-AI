from time import perf_counter
from typing import Any, Dict, List

from ..disease_knowledge.repository import DiseaseKnowledgeRepository
from ..image_processing.processor import ImageProcessor
from ..model_management.base import BaseDiseaseClassifier
from ..recommendations.explainer import RecommendationAdapter


def _format_class_fallback(class_id: str) -> Dict[str, Any]:
    """Parse a PlantVillage class ID like 'Tomato___Early_blight' into readable fields."""
    parts = class_id.split("___", 1)
    plant = parts[0].replace("_", " ").replace(",", "")
    raw_disease = parts[1].replace("_", " ").strip() if len(parts) > 1 else "Unknown"
    is_healthy = raw_disease.lower() == "healthy"
    return {
        "plant": plant,
        "disease": None if is_healthy else raw_disease,
        "is_healthy": is_healthy,
    }


class PredictionService:
    """Coordinates image preprocessing, model inference, knowledge retrieval, and explanation."""

    def __init__(
        self,
        image_processor: ImageProcessor,
        classifier: BaseDiseaseClassifier,
        knowledge_repo: DiseaseKnowledgeRepository,
        explainer: RecommendationAdapter,
        uncertain_threshold: float = 0.60,
        high_confidence_threshold: float = 0.80,
        min_confidence_margin: float = 0.15,
        max_normalized_entropy: float = 0.55,
        min_foliage_ratio: float = 0.08,
        min_detail_std: float = 6.0,
    ):
        self.image_processor = image_processor
        self.classifier = classifier
        self.knowledge_repo = knowledge_repo
        self.explainer = explainer
        self.uncertain_threshold = uncertain_threshold
        self.high_confidence_threshold = high_confidence_threshold
        self.min_confidence_margin = min_confidence_margin
        self.max_normalized_entropy = max_normalized_entropy
        self.min_foliage_ratio = min_foliage_ratio
        self.min_detail_std = min_detail_std

    def predict_image(self, image_bytes: bytes, filename: str = "") -> Dict[str, Any]:
        started = perf_counter()
        tensor = self.image_processor.preprocess_bytes(image_bytes, filename=filename)
        quality = self.image_processor.assess_image_quality(image_bytes)
        if hasattr(self.classifier, "predict_with_gradcam"):
            top_predictions, gradcam_image = self.classifier.predict_with_gradcam(
                tensor, original_image_bytes=image_bytes, top_k=3
            )
        else:
            top_predictions = self.classifier.predict(tensor, top_k=3)
            gradcam_image = None
        inference_ms = round((perf_counter() - started) * 1000, 2)

        best = top_predictions[0]
        confidence = best.confidence
        second_confidence = top_predictions[1].confidence if len(top_predictions) > 1 else 0.0
        confidence_margin = round(confidence - second_confidence, 6)
        normalized_entropy = float(getattr(self.classifier, "last_normalized_entropy", 0.0))

        uncertainty_reason = None
        if quality["pixel_std"] < self.min_detail_std:
            uncertainty_reason = "blurry_or_low_detail"
        elif quality["foliage_ratio"] < self.min_foliage_ratio:
            uncertainty_reason = "non_leaf_likely"
        elif confidence < self.uncertain_threshold:
            uncertainty_reason = "low_confidence"
        elif confidence_margin < self.min_confidence_margin:
            uncertainty_reason = "ambiguous_classes"
        elif normalized_entropy > self.max_normalized_entropy:
            uncertainty_reason = "high_entropy_ood"

        is_uncertain = uncertainty_reason is not None

        if is_uncertain:
            confidence_level = "low"
        elif confidence < self.high_confidence_threshold:
            confidence_level = "moderate"
        else:
            confidence_level = "high"

        record = self.knowledge_repo.get_by_class_id(best.class_id)
        parsed = _format_class_fallback(best.class_id)
        plant = record["plant"] if record else parsed["plant"]
        disease = record["disease"] if record else parsed["disease"]
        is_healthy = record["is_healthy"] if record else parsed["is_healthy"]

        explanation = self.explainer.explain(
            plant=plant,
            disease=disease,
            is_healthy=is_healthy,
            confidence=confidence,
            is_uncertain=is_uncertain,
            knowledge_record=record,
        )

        alternatives: List[Dict[str, Any]] = []
        for pred in top_predictions:
            alt_record = self.knowledge_repo.get_by_class_id(pred.class_id)
            alt_parsed = _format_class_fallback(pred.class_id)
            alternatives.append(
                {
                    "class_id": pred.class_id,
                    "plant": alt_record["plant"] if alt_record else alt_parsed["plant"],
                    "disease": alt_record["disease"] if alt_record else alt_parsed["disease"],
                    "is_healthy": alt_record["is_healthy"] if alt_record else alt_parsed["is_healthy"],
                    "confidence": pred.confidence,
                }
            )

        return {
            "status": "uncertain" if is_uncertain else "success",
            "is_uncertain": is_uncertain,
            "uncertainty_reason": uncertainty_reason,
            "confidence_level": confidence_level,
            "prediction": {
                "class_id": best.class_id,
                "plant": plant,
                "plant_part": record.get("plant_part", "leaf") if record else "leaf",
                "is_healthy": is_healthy,
                "disease": disease,
                "confidence": confidence,
            },
            "top_predictions": alternatives,
            "gradcam_image": gradcam_image,
            "knowledge": None
            if is_uncertain or not record
            else {
                "symptoms": record.get("symptoms", []),
                "prevention": record.get("prevention", []),
                "treatment": record.get("treatment", []),
                "references": record.get("references", []),
                "last_reviewed": record.get("last_reviewed"),
            },
            "explanation": explanation,
            "disclaimer": (
                "AI decision-support estimate only (trained on PlantVillage leaf images). "
                "Verify with a local agricultural specialist before applying chemical treatments."
            ),
            "meta": {
                "inference_ms": inference_ms,
                "model_name": self.classifier.metadata().get("model_name", "EfficientNetB0"),
                "confidence_margin": confidence_margin,
                "normalized_entropy": normalized_entropy,
                "foliage_ratio": quality["foliage_ratio"],
                "pixel_std": quality["pixel_std"],
            },
        }
