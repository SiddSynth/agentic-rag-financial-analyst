"""Tests for multi-company filtering, RRF preservation, citation validity, and mixed routes."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from backend.corpus import detect_companies
from backend.rag_engine import (
    FootnoteResearchEngine,
    GroundedNarrativeOutput,
    HybridRetriever,
    LLMClaimItem,
    StructuredRouterOutput,
    check_out_of_scope_query,
    validate_and_map_claims,
)


def _sample_corpus() -> List[Dict[str, Any]]:
    identical_boilerplate = (
        "Our quarterly operating results may fluctuate due to seasonal demand and macroeconomic conditions."
    )
    return [
        {
            "chunk_id": "aapl_fy23::chunk_0010",
            "text": identical_boilerplate,
            "metadata": {
                "chunk_id": "aapl_fy23::chunk_0010",
                "source": "aapl_fy23.html",
                "company": "Apple",
                "ticker": "AAPL",
                "fiscal_year": 2023,
                "filing_type": "Form 10-K",
                "sec_url": "https://www.sec.gov/apple",
            },
        },
        {
            "chunk_id": "msft_fy23::chunk_0020",
            "text": identical_boilerplate,
            "metadata": {
                "chunk_id": "msft_fy23::chunk_0020",
                "source": "msft_fy23.html",
                "company": "Microsoft",
                "ticker": "MSFT",
                "fiscal_year": 2023,
                "filing_type": "Form 10-K",
                "sec_url": "https://www.sec.gov/msft",
            },
        },
        {
            "chunk_id": "nvda_fy24::chunk_0030",
            "text": (
                "Data Center revenue in fiscal year 2024 grew significantly driven by NVIDIA Hopper GPU "
                "computing platform demand for generative AI and large language models."
            ),
            "metadata": {
                "chunk_id": "nvda_fy24::chunk_0030",
                "source": "nvda_fy24.html",
                "company": "NVIDIA",
                "ticker": "NVDA",
                "fiscal_year": 2024,
                "filing_type": "Form 10-K",
                "sec_url": "https://www.sec.gov/nvda",
            },
        },
    ]


def _mock_vector_search(corpus: List[Dict[str, Any]]):
    def _fn(query: str, limit: int, source_filter: Optional[str]) -> List[Dict[str, Any]]:
        filtered = [c for c in corpus if not source_filter or c["metadata"]["source"] == source_filter]
        return [
            {
                "chunk_id": c["chunk_id"],
                "text": c["text"],
                "metadata": c["metadata"],
                "vector_score": 0.9 - i * 0.05,
                "rank": i + 1,
            }
            for i, c in enumerate(filtered[:limit])
        ]

    return _fn


def test_detect_all_companies_without_if_elif_truncation():
    specs = detect_companies("Compare Apple, Microsoft, and NVIDIA risk disclosures")
    assert [s.ticker for s in specs] == ["AAPL", "MSFT", "NVDA"]


def test_rrf_does_not_collapse_identical_text_from_different_sources():
    corpus = _sample_corpus()
    retriever = HybridRetriever(corpus_records=corpus, vector_search_fn=_mock_vector_search(corpus))
    res = retriever.hybrid_retrieve("Compare Apple and Microsoft seasonal operating results", top_k=4)
    chunks = res["chunks"]
    assert res["multi_company_isolated"] is True
    sources = {c["source"] for c in chunks}
    chunk_ids = {c["chunk_id"] for c in chunks}
    assert sources == {"aapl_fy23.html", "msft_fy23.html"}
    assert chunk_ids == {"aapl_fy23::chunk_0010", "msft_fy23::chunk_0020"}


def test_citation_validation_strips_nonexistent_chunk_indices():
    corpus = _sample_corpus()
    retrieved = [
        {
            "chunk_id": corpus[2]["chunk_id"],
            "text": corpus[2]["text"],
            "metadata": corpus[2]["metadata"],
            "source": "nvda_fy24.html",
            "rrf_score": 0.032,
            "bm25_rank": 1,
            "vector_rank": 1,
        }
    ]
    llm_out = GroundedNarrativeOutput(
        summary="NVIDIA Data Center revenue grew via Hopper GPU demand.",
        claims=[
            LLMClaimItem(statement="Hopper GPU demand drove Data Center growth.", citation_numbers=[1, 99]),
            LLMClaimItem(statement="Fabricated unsupported claim.", citation_numbers=[42]),
        ],
    )
    claims, evidence, limits = validate_and_map_claims(llm_out, retrieved, "NVIDIA Data Center growth")
    assert claims[0].citation_numbers == [1]
    assert claims[0].citation_chunk_ids == ["nvda_fy24::chunk_0030"]
    assert claims[0].verified_in_retrieval_set is True
    assert claims[1].citation_numbers == []
    assert claims[1].verified_in_retrieval_set is False
    assert any("stripped" in note.lower() for note in limits)
    assert evidence[0].support_status == "mapped_to_claim"


def test_unsupported_query_returns_insufficient_evidence():
    reason = check_out_of_scope_query("What is Tesla's stock price today?")
    assert reason is not None

    corpus = _sample_corpus()
    retriever = HybridRetriever(corpus_records=corpus, vector_search_fn=_mock_vector_search(corpus))
    engine = FootnoteResearchEngine(retriever=retriever, llm=object())
    res = engine.research("What is Tesla's stock price today?")
    assert res.route == "INSUFFICIENT_EVIDENCE"
    assert res.insufficient_evidence is True
    assert res.evidence == []


class _FakeStructuredLLM:
    def __init__(self, schema):
        self.schema = schema

    def invoke(self, prompt):
        if self.schema is StructuredRouterOutput:
            return StructuredRouterOutput(route="MIXED")
        if self.schema is GroundedNarrativeOutput:
            return GroundedNarrativeOutput(
                summary="Growth was driven by NVIDIA Hopper GPU computing platform demand.",
                claims=[
                    LLMClaimItem(
                        statement="Hopper GPU demand for generative AI drove Data Center growth.",
                        citation_numbers=[1],
                    )
                ],
                insufficient_evidence=False,
                limitations=[],
            )
        raise RuntimeError("Force rule-based fallback for calculation planning in unit test")


class _FakeLLM:
    def with_structured_output(self, schema):
        return _FakeStructuredLLM(schema)


def test_mixed_query_combines_pandas_receipt_and_filing_evidence():
    corpus = _sample_corpus()
    retriever = HybridRetriever(corpus_records=corpus, vector_search_fn=_mock_vector_search(corpus))
    engine = FootnoteResearchEngine(retriever=retriever, llm=_FakeLLM())
    res = engine.research("How much did NVIDIA's revenue grow from 2023 to 2024, and what factors contributed?")
    assert res.route == "MIXED"
    assert res.insufficient_evidence is False
    assert res.calculation_receipt is not None
    assert res.calculation_receipt.status == "ok"
    assert "+125.85%" in res.calculation_receipt.result_formatted
    assert len(res.claims) == 1
    assert res.claims[0].citation_chunk_ids == ["nvda_fy24::chunk_0030"]
    assert res.execution_trace.processing_ms >= 0
