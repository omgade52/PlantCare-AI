from collections import OrderedDict
import json
import time
from typing import Any, Dict, List, Optional, Tuple

from ..disease_knowledge.repository import DiseaseKnowledgeRepository
from ..recommendations.llm_client import LLMClient


class PredictionChatbot:
    """Conversational assistant scoped to a specific leaf disease prediction."""

    def __init__(
        self,
        knowledge_repo: DiseaseKnowledgeRepository,
        llm_client: LLMClient,
        cache_ttl_seconds: int = 600,
    ):
        self.knowledge_repo = knowledge_repo
        self.llm_client = llm_client
        self.cache_ttl_seconds = cache_ttl_seconds
        self._answer_cache: OrderedDict[Tuple[str, bool, str], Tuple[float, Dict[str, Any]]] = OrderedDict()

    def _get_cached(self, key: Tuple[str, bool, str]) -> Optional[Dict[str, Any]]:
        item = self._answer_cache.get(key)
        if not item:
            return None
        ts, payload = item
        if time.monotonic() - ts > self.cache_ttl_seconds:
            self._answer_cache.pop(key, None)
            return None
        self._answer_cache.move_to_end(key)
        return dict(payload)

    def _set_cached(self, key: Tuple[str, bool, str], payload: Dict[str, Any]) -> None:
        self._answer_cache[key] = (time.monotonic(), dict(payload))
        self._answer_cache.move_to_end(key)
        while len(self._answer_cache) > 100:
            self._answer_cache.popitem(last=False)

    def ask(
        self,
        question: str,
        prediction_context: Dict[str, Any],
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Dict[str, Any]:
        question = (question or "").strip()
        if not question:
            raise ValueError("Please enter a question about the prediction.")

        if not isinstance(prediction_context, dict):
            raise ValueError("Invalid 'prediction_context' object.")

        class_id = str(prediction_context.get("class_id") or "")
        plant = str(prediction_context.get("plant") or "Unknown plant")
        disease = prediction_context.get("disease")
        is_healthy = bool(prediction_context.get("is_healthy", False))
        try:
            raw_conf = prediction_context.get("confidence", 0.0)
            confidence = float(0.0 if raw_conf is None else raw_conf)
        except (TypeError, ValueError) as exc:
            raise ValueError("Invalid 'confidence' value in prediction_context.") from exc
        is_uncertain = bool(prediction_context.get("is_uncertain", False))
        safe_history = [m for m in history if isinstance(m, dict)] if isinstance(history, list) else []

        if is_uncertain:
            return {
                "answer": (
                    f"Because the model confidence is low ({confidence * 100:.1f}%), I cannot safely "
                    "recommend disease-specific treatments for this image. Please upload a clearer, "
                    "well-lit close-up of a single leaf, or consult a local agricultural specialist."
                ),
                "source": "safety_guard",
            }

        can_cache = bool(class_id) and len(safe_history) <= 1
        cache_key = (class_id, is_healthy, question.lower().strip(" ?!."))
        if can_cache:
            cached = self._get_cached(cache_key)
            if cached is not None:
                return cached

        record = self.knowledge_repo.get_by_class_id(class_id) if class_id else None

        if self.llm_client.is_configured and record:
            facts = {
                "plant": plant,
                "status": "Healthy" if is_healthy else f"Diseased ({disease})",
                "confidence_percent": round(confidence * 100, 1),
                "symptoms": record.get("symptoms", []),
                "prevention": record.get("prevention", []),
                "treatment": record.get("treatment", []),
                "references": record.get("references", []),
            }
            system_prompt = (
                "You are PlantCare AI's Prediction Assistant. Help the user understand their leaf scan result "
                "using ONLY the verified facts below. Never change the predicted diagnosis, and never invent "
                "specific chemical dosages or unverified pesticide brands. Keep answers concise and helpful."
            )
            user_prompt = f"Verified Scan Facts:\n{json.dumps(facts, indent=2)}\n\nUser Question: {question}"
            llm_answer = self.llm_client.chat(system_prompt, user_prompt, history=history)
            if llm_answer:
                result = {"answer": llm_answer, "source": f"{self.llm_client.provider}_prediction_chat"}
                if can_cache:
                    self._set_cached(cache_key, result)
                return result

        result = {
            "answer": self._deterministic_answer(question, plant, disease, is_healthy, confidence, record),
            "source": "verified_knowledge_chat",
        }
        if can_cache:
            self._set_cached(cache_key, result)
        return result

    @staticmethod
    def _deterministic_answer(
        question: str,
        plant: str,
        disease: Optional[str],
        is_healthy: bool,
        confidence: float,
        record: Optional[Dict[str, Any]],
    ) -> str:
        if not record:
            return (
                f"Your scan matched {plant}"
                + (f" ({disease})" if disease else " (Healthy)")
                + f" at {confidence * 100:.1f}% confidence. Verified knowledge details are unavailable "
                "for this class; please consult a local agricultural extension officer."
            )

        q = question.lower()
        symptoms = record.get("symptoms", [])
        prevention = record.get("prevention", [])
        treatment = record.get("treatment", [])

        if any(w in q for w in ("treat", "cure", "medicine", "spray", "fungicide", "control", "fix", "do")):
            steps = " ".join(treatment)
            return f"For **{plant}** ({'Healthy' if is_healthy else disease}): {steps}"

        if any(w in q for w in ("prevent", "avoid", "stop", "spread", "future", "protect")):
            steps = " ".join(prevention)
            return f"Prevention steps for **{plant}** ({'Healthy' if is_healthy else disease}): {steps}"

        if any(w in q for w in ("symptom", "sign", "look", "why", "spot", "leaf")):
            signs = " ".join(symptoms)
            return f"Key visual signs for **{plant}** ({'Healthy' if is_healthy else disease}): {signs}"

        if any(w in q for w in ("sure", "confidence", "accurate", "trust", "reliable")):
            return (
                f"The model estimated **{plant}** ({'Healthy' if is_healthy else disease}) with "
                f"**{confidence * 100:.1f}% confidence**. Compare the leaf against these symptoms: "
                f"{symptoms[0] if symptoms else 'N/A'}"
            )

        if is_healthy:
            return (
                f"Your **{plant}** leaf appears healthy ({confidence * 100:.1f}% confidence). "
                f"Recommended care: {prevention[0] if prevention else 'Continue regular watering and monitoring.'}"
            )

        return (
            f"Summary for **{plant} — {disease}** ({confidence * 100:.1f}% confidence):\n"
            f"• **Symptoms:** {symptoms[0] if symptoms else 'N/A'}\n"
            f"• **Next step:** {treatment[0] if treatment else 'Consult a local agricultural advisor.'}\n"
            f"• **Prevention:** {prevention[0] if prevention else 'Maintain good airflow and sanitation.'}"
        )
