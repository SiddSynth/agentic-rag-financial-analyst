"""CLI entrypoint for The Footnote / Agentic Financial Research engine (eval-free)."""

from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.rag_engine import FootnoteResearchEngine


class AgenticRAG:
    """Backward-compatible wrapper around FootnoteResearchEngine (no eval())."""

    def __init__(self):
        self.engine = FootnoteResearchEngine()
        self.df = self.engine.df

    def route_query(self, query: str) -> str:
        return self.engine.route_query(query)

    def run(self, query: str):
        res = self.engine.research(query)
        print(f"User Query: '{query}'")
        print(f"Routed to: [{res.route}] ({res.execution_trace.processing_ms} ms)")
        print("\nANSWER:")
        print(res.answer_summary)
        if res.calculation_receipt and res.calculation_receipt.status == "ok":
            print(f"\nCALCULATION: {res.calculation_receipt.formula} -> {res.calculation_receipt.result_formatted}")
        if res.evidence:
            print("\nEVIDENCE:")
            for ev in res.evidence:
                print(f"- [{ev.citation_number}] {ev.chunk_id} ({ev.source})")
        print("=" * 50)
        return res


if __name__ == "__main__":
    if "GOOGLE_API_KEY" not in os.environ:
        print("ERROR: GOOGLE_API_KEY environment variable is not set.")
        sys.exit(1)

    agent = AgenticRAG()
    agent.run("How much did NVIDIA's revenue grow between FY2023 and FY2024?")
    agent.run("What are the key risk factors discussed in NVIDIA's filing?")
