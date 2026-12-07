"""CLI wrapper and backward-compatible HybridRAG interface."""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.corpus import detect_companies
from backend.rag_engine import FootnoteResearchEngine, HybridRetriever, tokenize


class HybridRAG:
    """Backward-compatible HybridRAG wrapper backed by the upgraded multi-company retriever."""

    def __init__(self):
        self.retriever = HybridRetriever()
        self.engine = FootnoteResearchEngine(retriever=self.retriever)

    def _detect_source_filter(self, query: str):
        """Return matching source filenames for all companies detected in the query."""
        return [spec.source for spec in detect_companies(query)]

    def hybrid_retrieve(self, query: str, top_k: int = 5, rrf_constant: int = 60):
        res = self.retriever.hybrid_retrieve(query, top_k=top_k, rrf_constant=rrf_constant)
        return res["chunks"]

    def answer_question(self, query: str):
        response = self.engine.research(query)
        return response.answer_summary, [e.model_dump() for e in response.evidence]


if __name__ == "__main__":
    if "GOOGLE_API_KEY" not in os.environ:
        print("ERROR: GOOGLE_API_KEY environment variable is not set.")
        sys.exit(1)

    rag = HybridRAG()
    query = "What are the key risk factors discussed in NVIDIA's filing?"
    print(f"User Query: '{query}'")
    answer, sources = rag.answer_question(query)
    print("\nANSWER:")
    print(answer)
    print("\nSOURCES CITED:")
    for doc in sources:
        print(f"- {doc['chunk_id']} ({doc['source']})")
