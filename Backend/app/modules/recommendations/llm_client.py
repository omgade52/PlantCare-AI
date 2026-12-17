import http.client
import json
import threading
from typing import Any, Dict, List, Optional


class LLMClient:
    """Lightweight adapter for free-tier LLM APIs (Groq or Google Gemini) with HTTP keep-alive."""

    def __init__(self, provider: str = "none", api_key: str = "", model: str = ""):
        self.provider = (provider or "none").strip().lower()
        self.api_key = (api_key or "").strip()
        self.model = (model or "").strip()
        self._lock = threading.Lock()
        self._conns: Dict[str, http.client.HTTPSConnection] = {}

    @property
    def is_configured(self) -> bool:
        return self.provider in ("groq", "gemini") and bool(self.api_key)

    def _post_json(
        self,
        host: str,
        path: str,
        payload_bytes: bytes,
        headers: Dict[str, str],
        timeout: int = 25,
    ) -> Optional[Dict]:
        """Send an HTTPS POST reusing a keep-alive connection, retrying once on stale socket."""
        with self._lock:
            for attempt in range(2):
                conn = self._conns.get(host)
                if conn is None:
                    conn = http.client.HTTPSConnection(host, timeout=timeout)
                    self._conns[host] = conn
                try:
                    conn.request("POST", path, body=payload_bytes, headers=headers)
                    resp = conn.getresponse()
                    raw = resp.read()
                    if resp.status != 200:
                        return None
                    return json.loads(raw.decode("utf-8"))
                except (http.client.HTTPException, OSError, TimeoutError, ValueError):
                    try:
                        conn.close()
                    except Exception:
                        pass
                    self._conns.pop(host, None)
                    if attempt == 1:
                        return None
        return None

    @staticmethod
    def _sanitize_history(history: Any) -> List[Dict[str, str]]:
        if not isinstance(history, list):
            return []
        cleaned: List[Dict[str, str]] = []
        for item in history[-6:]:
            if isinstance(item, dict):
                content = str(item.get("content") or "").strip()
                if content:
                    role = "assistant" if item.get("role") == "assistant" else "user"
                    cleaned.append({"role": role, "content": content})
        return cleaned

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

        safe_history = self._sanitize_history(history)
        if self.provider == "groq":
            return self._call_groq(system_prompt, user_message, safe_history, temperature, max_tokens)
        if self.provider == "gemini":
            return self._call_gemini(system_prompt, user_message, safe_history, temperature, max_tokens)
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

        data = self._post_json(
            host="api.groq.com",
            path="/openai/v1/chat/completions",
            payload_bytes=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {self.api_key}",
                "Connection": "keep-alive",
            },
        )
        if not data:
            return None
        try:
            return data["choices"][0]["message"]["content"].strip()
        except (KeyError, IndexError, TypeError):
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
        path = f"/v1beta/models/{model_name}:generateContent?key={self.api_key}"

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

        data = self._post_json(
            host="generativelanguage.googleapis.com",
            path=path,
            payload_bytes=payload,
            headers={
                "Content-Type": "application/json",
                "Connection": "keep-alive",
            },
        )
        if not data:
            return None
        try:
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
        except (KeyError, IndexError, TypeError):
            return None
