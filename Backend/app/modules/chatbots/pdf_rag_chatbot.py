from collections import OrderedDict
import io
import math
from pathlib import Path
import re
from typing import Any, Dict, List, Optional, Tuple

from pypdf import PdfReader

from ..recommendations.llm_client import LLMClient


_STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have",
    "in", "is", "it", "of", "on", "or", "that", "the", "to", "was", "were", "will",
    "with", "what", "when", "where", "which", "who", "how", "why", "can", "do", "does",
    "my", "i", "we", "you", "your", "our", "this", "these", "those", "if", "into",
}


def _tokenize(text: str) -> List[str]:
    tokens = re.findall(r"[a-z0-9]{2,}", text.lower())
    return [t for t in tokens if t not in _STOPWORDS]


class _PdfIndex:
    """Immutable-style index for a single parsed PDF document."""

    def __init__(self, pdf_name: str, page_count: int, chunks: List[Dict[str, Any]], idf: Dict[str, float]):
        self.pdf_name = pdf_name
        self.page_count = page_count
        self.chunks = chunks
        self.idf = idf


class FarmingPdfChatbot:
    """RAG chatbot that answers farmer questions grounded in an indexed farming PDF per session."""

    def __init__(
        self,
        llm_client: LLMClient,
        default_pdf_path: Optional[Path] = None,
        max_sessions: int = 20,
    ):
        self.llm_client = llm_client
        self.max_sessions = max_sessions
        self._default_index: Optional[_PdfIndex] = None
        self._session_indexes: OrderedDict[str, _PdfIndex] = OrderedDict()

        if default_pdf_path and default_pdf_path.exists():
            self._default_index = self._parse_pdf_bytes(
                default_pdf_path.read_bytes(),
                filename=default_pdf_path.name,
            )

    def _get_index(self, session_id: str = "default") -> Optional[_PdfIndex]:
        sid = (session_id or "default").strip() or "default"
        if sid in self._session_indexes:
            self._session_indexes.move_to_end(sid)
            return self._session_indexes[sid]
        return self._default_index

    def status(self, session_id: str = "default") -> Dict[str, Any]:
        index = self._get_index(session_id)
        return {
            "loaded": index is not None and len(index.chunks) > 0,
            "pdf_name": index.pdf_name if index else "",
            "page_count": index.page_count if index else 0,
            "chunk_count": len(index.chunks) if index else 0,
            "llm_mode": self.llm_client.provider if self.llm_client.is_configured else "local_rag_grounded",
        }

    def load_pdf_bytes(
        self,
        pdf_bytes: bytes,
        filename: str = "farming_guide.pdf",
        session_id: str = "default",
    ) -> Dict[str, Any]:
        index = self._parse_pdf_bytes(pdf_bytes, filename=filename)
        sid = (session_id or "default").strip() or "default"
        if sid == "default":
            self._default_index = index
        else:
            self._session_indexes[sid] = index
            self._session_indexes.move_to_end(sid)
            while len(self._session_indexes) > self.max_sessions:
                self._session_indexes.popitem(last=False)
        return self.status(sid)

    def _parse_pdf_bytes(self, pdf_bytes: bytes, filename: str) -> _PdfIndex:
        if not pdf_bytes:
            raise ValueError("Uploaded PDF file is empty.")

        reader = PdfReader(io.BytesIO(pdf_bytes))
        extracted_chunks: List[Dict[str, Any]] = []

        for page_idx, page in enumerate(reader.pages, start=1):
            raw_text = (page.extract_text() or "").strip()
            if not raw_text:
                continue
            cleaned = re.sub(r"\s+", " ", raw_text)
            for chunk_text in self._split_text(cleaned, chunk_size=550, overlap=100):
                tokens = _tokenize(chunk_text)
                if tokens:
                    extracted_chunks.append(
                        {
                            "page": page_idx,
                            "text": chunk_text,
                            "tokens": tokens,
                        }
                    )

        if not extracted_chunks:
            raise ValueError(
                "Could not extract readable text from this PDF. Ensure it is not a scanned image-only PDF."
            )

        idf = self._build_idf(extracted_chunks)
        return _PdfIndex(
            pdf_name=filename,
            page_count=len(reader.pages),
            chunks=extracted_chunks,
            idf=idf,
        )

    @staticmethod
    def _split_text(text: str, chunk_size: int = 550, overlap: int = 100) -> List[str]:
        if len(text) <= chunk_size:
            return [text]
        chunks = []
        start = 0
        while start < len(text):
            end = min(len(text), start + chunk_size)
            if end < len(text):
                last_period = text.rfind(". ", start + chunk_size // 2, end)
                if last_period != -1:
                    end = last_period + 1
            chunks.append(text[start:end].strip())
            if end >= len(text):
                break
            start = max(end - overlap, start + 1)
        return [c for c in chunks if c]

    @staticmethod
    def _build_idf(chunks: List[Dict[str, Any]]) -> Dict[str, float]:
        doc_freq: Dict[str, int] = {}
        n_docs = len(chunks)
        for chunk in chunks:
            for tok in set(chunk["tokens"]):
                doc_freq[tok] = doc_freq.get(tok, 0) + 1
        return {
            tok: math.log((n_docs + 1) / (df + 1)) + 1.0
            for tok, df in doc_freq.items()
        }

    @staticmethod
    def _retrieve(index: _PdfIndex, query: str, top_k: int = 3) -> List[Tuple[float, Dict[str, Any]]]:
        q_tokens = _tokenize(query)
        if not q_tokens or not index.chunks:
            return []

        scored: List[Tuple[float, Dict[str, Any]]] = []
        for chunk in index.chunks:
            c_tokens = chunk["tokens"]
            tf_counts: Dict[str, int] = {}
            for tok in c_tokens:
                tf_counts[tok] = tf_counts.get(tok, 0) + 1

            score = 0.0
            for qt in q_tokens:
                if qt in tf_counts:
                    tf = 1.0 + math.log(tf_counts[qt])
                    score += tf * index.idf.get(qt, 1.0)

            if score > 0:
                score = score / (math.sqrt(len(c_tokens)) + 1.0)
                scored.append((score, chunk))

        scored.sort(key=lambda pair: pair[0], reverse=True)
        return scored[:top_k]

    def ask(
        self,
        question: str,
        history: Optional[List[Dict[str, str]]] = None,
        session_id: str = "default",
    ) -> Dict[str, Any]:
        question = (question or "").strip()
        if not question:
            raise ValueError("Please enter a question.")

        index = self._get_index(session_id)
        if not index or not index.chunks:
            return {
                "answer": "No farming guide PDF is currently loaded. Please upload a PDF to start asking questions.",
                "citations": [],
                "source": "no_pdf",
            }

        q_lower = question.lower().strip(" ?!.")
        if q_lower in {"hi", "hello", "hey", "help", "what can you do", "who are you"}:
            return {
                "answer": (
                    f"Hello! I am your **PlantCare Farming Assistant**, currently reading **{index.pdf_name}** "
                    f"({index.page_count} pages). Ask me anything about soil health, irrigation, monsoon care, "
                    "crop rotation, or pest management."
                ),
                "citations": [],
                "source": "greeting",
            }

        # Include recent user turn for short follow-up questions
        retrieval_query = question
        if history and len(_tokenize(question)) <= 3:
            prev_user = [m.get("content", "") for m in reversed(history) if m.get("role") == "user"]
            if prev_user:
                retrieval_query = f"{prev_user[0]} {question}"

        matches = self._retrieve(index, retrieval_query, top_k=3)
        if not matches:
            return {
                "answer": (
                    f"I searched '{index.pdf_name}', but couldn't find a strong match for that question. "
                    "Try asking about soil health, irrigation, pest/disease prevention, composting, or crop rotation."
                ),
                "citations": [],
                "source": "pdf_no_match",
            }

        citations = [
            {
                "page": chunk["page"],
                "excerpt": chunk["text"][:220] + ("..." if len(chunk["text"]) > 220 else ""),
            }
            for _score, chunk in matches
        ]

        context_block = "\n\n".join(
            f"[Page {chunk['page']}]: {chunk['text']}" for _score, chunk in matches
        )

        if self.llm_client.is_configured:
            system_prompt = (
                "You are PlantCare AI's Farming Assistant. Answer the farmer's question clearly and "
                "practically using ONLY the provided PDF excerpts. Cite page numbers like (Page 2). "
                "If the excerpts do not cover part of the question, say so honestly and recommend consulting "
                "a local agricultural extension officer."
            )
            user_prompt = f"PDF Excerpts ({index.pdf_name}):\n{context_block}\n\nFarmer Question: {question}"
            llm_answer = self.llm_client.chat(system_prompt, user_prompt, history=history)
            if llm_answer:
                return {
                    "answer": llm_answer,
                    "citations": citations,
                    "source": f"{self.llm_client.provider}_pdf_rag",
                }

        top_text = matches[0][1]["text"]
        pages_str = ", ".join(f"Page {c['page']}" for c in citations)
        answer_parts = [f"Based on **{index.pdf_name}** ({pages_str}):\n\n{top_text}"]
        if len(matches) > 1 and matches[1][1]["page"] != matches[0][1]["page"]:
            answer_parts.append(f"Related guidance (Page {matches[1][1]['page']}): {matches[1][1]['text']}")

        return {
            "answer": "\n\n".join(answer_parts),
            "citations": citations,
            "source": "local_pdf_rag",
        }
