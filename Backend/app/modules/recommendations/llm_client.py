import json
from typing import Dict, List, Optional
import urllib.error
import urllib.request


class LLMClient:
    """Lightweight adapter for free-tier LLM APIs (Groq or Google Gemini)."""

    def __init__(self, provider: str = "none", api_key: str = "", model: str = ""):
        self.provider = (provider or "none").strip().lower()
        self.api_key = (api_key or "").strip()
        self.model = (model or "").strip()

    @property
    def is_configured(self) -> bool:
        return self.provider in ("groq", "gemini") and bool(self.api_key)

    def chat(
        self,
        system_prompt: str,
        user_message: str,
        history: Optional[List[Dict[str, str]]] = None,
        temperature: float = 0.25,
        max_tokens: int = 380,
    ) -> Optional[str]:
        if not self.is_configured:
            return None

        if self.provider == "groq":
            return self._call_groq(system_prompt, user_message, history or [], temperature, max_tokens)
        if self.provider == "gemini":
            return self._call_gemini(system_prompt, user_message, history or [], temperature, max_tokens)
        return None

    def _call_groq(
        self,
        system_prompt: str,
        user_message: str,
        history: List[Dict[str, str]],
        temperature: float,
        max_tokens: int,
    ) -> Optional[str]:
        model_name = self.model or "llama-3.1-8b-instant"
        messages = [{"role": "system", "content": system_prompt}]
        for item in history[-6:]:
            role = "assistant" if item.get("role") == "assistant" else "user"
            content = (item.get("content") or "").strip()
            if content:
                messages.append({"role": role, "content": content})
        messages.append({"role": "user", "content": user_message})

        payload = json.dumps(
            {
                "model": model_name,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens,
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            "https://api.groq.com/openai/v1/chat/completions",
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["choices"][0]["message"]["content"].strip()
        except (urllib.error.URLError, KeyError, IndexError, TimeoutError, ValueError):
            return None

    def _call_gemini(
        self,
        system_prompt: str,
        user_message: str,
        history: List[Dict[str, str]],
        temperature: float,
        max_tokens: int,
    ) -> Optional[str]:
        model_name = self.model or "gemini-3.8-flash"
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{model_name}:generateContent?key={self.api_key}"
        )

        contents = []
        for item in history[-6:]:
            role = "model" if item.get("role") == "assistant" else "user"
            text = (item.get("content") or "").strip()
            if text:
                contents.append({"role": role, "parts": [{"text": text}]})
        contents.append({"role": "user", "parts": [{"text": user_message}]})

        payload = json.dumps(
            {
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": contents,
                "generationConfig": {
                    "temperature": temperature,
                    "maxOutputTokens": max_tokens,
                },
            }
        ).encode("utf-8")

        req = urllib.request.Request(
            url,
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (urllib.error.URLError, KeyError, IndexError, TimeoutError, ValueError):
            return None
