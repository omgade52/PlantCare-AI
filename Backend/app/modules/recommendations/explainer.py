from abc import ABC, abstractmethod
import json
from typing import Any, Dict, Optional

from .llm_client import LLMClient


class RecommendationAdapter(ABC):
    """Interface for generating plain-language explanations grounded in verified facts."""

    @abstractmethod
    def explain(
        self,
        plant: str,
        disease: Optional[str],
        is_healthy: bool,
        confidence: float,
        is_uncertain: bool,
        knowledge_record: Optional[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """Return a structured plain-language explanation and source mode."""


class GroundedExplainer(RecommendationAdapter):
    """Generates cautious, fact-grounded explanations via LLMClient or deterministic fallback."""

    def __init__(
        self,
        llm_client: Optional[LLMClient] = None,
        provider: str = "none",
        api_key: str = "",
        model: str = "",
    ):
        self.llm_client = llm_client or LLMClient(provider=provider, api_key=api_key, model=model)

    def explain(
        self,
        plant: str,
        disease: Optional[str],
        is_healthy: bool,
        confidence: float,
        is_uncertain: bool,
        knowledge_record: Optional[Dict[str, Any]],
    ) -> Dict[str, Any]:
        if is_uncertain:
            return {
                "summary": (
                    f"The model's confidence ({confidence * 100:.1f}%) or class separation is too low "
                    "for a reliable estimate. The image may be blurry, poorly lit, contain multiple leaves, "
                    "or show a plant/object outside the 38 supported classes. Please upload a clear, "
                    "close-up photo of a single leaf against a simple background, or consult a local "
                    "agricultural expert."
                ),
                "source": "rule_based_safety",
            }

        if not knowledge_record:
            return {
                "summary": (
                    f"Estimated match: {plant}"
                    + (f" — {disease}" if disease else " (Healthy)")
                    + f" ({confidence * 100:.1f}% confidence). Detailed verified guidance is not "
                    "available in the knowledge base for this class; please consult a local "
                    "agricultural extension service."
                ),
                "source": "rule_based_fallback",
            }

        if self.llm_client.is_configured:
            llm_text = self._try_llm_explain(plant, disease, is_healthy, confidence, knowledge_record)
            if llm_text:
                return {"summary": llm_text, "source": f"{self.llm_client.provider}_grounded"}

        return {
            "summary": self._build_deterministic_summary(plant, disease, is_healthy, confidence, knowledge_record),
            "source": "verified_knowledge_summary",
        }

    @staticmethod
    def _build_deterministic_summary(
        plant: str,
        disease: Optional[str],
        is_healthy: bool,
        confidence: float,
        record: Dict[str, Any],
    ) -> str:
        if is_healthy:
            prevention_tip = record.get("prevention", ["Continue routine crop care."])[0]
            return (
                f"This {plant} leaf appears healthy (estimated {confidence * 100:.1f}% confidence). "
                f"To keep it healthy: {prevention_tip}"
            )

        symptom_tip = record.get("symptoms", [""])[0]
        treatment_tip = record.get("treatment", ["Consult a local agricultural extension service."])[0]
        return (
            f"The leaf shows visual patterns consistent with {disease} on {plant} "
            f"(estimated {confidence * 100:.1f}% confidence). "
            f"Typical sign: {symptom_tip} "
            f"Recommended next step: {treatment_tip}"
        )

    def _try_llm_explain(
        self,
        plant: str,
        disease: Optional[str],
        is_healthy: bool,
        confidence: float,
        record: Dict[str, Any],
    ) -> Optional[str]:
        facts = {
            "plant": plant,
            "status": "Healthy" if is_healthy else f"Diseased ({disease})",
            "confidence_percent": round(confidence * 100, 1),
            "symptoms": record.get("symptoms", []),
            "prevention": record.get("prevention", []),
            "treatment": record.get("treatment", []),
        }
        system_prompt = (
            "You are an agricultural decision-support assistant. Summarize the verified facts "
            "in 3-4 clear, simple sentences for a farmer or student. "
            "STRICT RULES: Do NOT change the plant or disease name. Do NOT invent pesticide names, "
            "chemical dosages, or application schedules. Frame the prediction as an AI estimate."
        )
        user_prompt = f"Verified facts:\n{json.dumps(facts, indent=2)}"
        return self.llm_client.chat(system_prompt, user_prompt, temperature=0.2, max_tokens=220)
