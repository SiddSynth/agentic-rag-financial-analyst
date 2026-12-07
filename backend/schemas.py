"""Pydantic request and response schemas for The Footnote API."""

from __future__ import annotations

import re
from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

from backend.calculator import CalculationReceipt, TickerName


class ResearchRequest(BaseModel):
    query: str = Field(..., min_length=3, max_length=500)
    mode: Literal["auto", "demo", "live"] = "auto"
    company_filter: Optional[List[TickerName]] = None

    @field_validator("query")
    @classmethod
    def sanitize_query(cls, value: str) -> str:
        cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", value).strip()
        cleaned = re.sub(r"\s+", " ", cleaned)
        if len(cleaned) < 3:
            raise ValueError("Research question must be at least 3 characters.")
        return cleaned


class EvidenceChunk(BaseModel):
    citation_number: Optional[int] = None
    chunk_id: str
    source: str
    company: str
    ticker: str
    fiscal_year: int
    filing_type: str
    sec_url: str
    text: str
    highlight_terms: List[str] = Field(default_factory=list)
    rrf_score: float
    bm25_rank: Optional[int] = None
    vector_rank: Optional[int] = None
    retrieval_status: Literal["retrieved_from_filing"] = "retrieved_from_filing"
    support_status: Literal["mapped_to_claim", "retrieved_context_only"] = "retrieved_context_only"


class AnswerClaim(BaseModel):
    statement: str
    citation_numbers: List[int] = Field(default_factory=list)
    citation_chunk_ids: List[str] = Field(default_factory=list)
    verified_in_retrieval_set: bool = False


class ExecutionStepSummary(BaseModel):
    step: str
    detail: str


class RRFTraceItem(BaseModel):
    chunk_id: str
    source: str
    company: str
    bm25_rank: Optional[int] = None
    vector_rank: Optional[int] = None
    rrf_score: float


class ExecutionTrace(BaseModel):
    route: Literal["NUMERIC", "NARRATIVE", "MIXED", "INSUFFICIENT_EVIDENCE"]
    detected_companies: List[str] = Field(default_factory=list)
    retrieval_methods: List[str] = Field(default_factory=list)
    chunks_searched: int = 0
    chunks_returned: int = 0
    rrf_rankings: List[RRFTraceItem] = Field(default_factory=list)
    processing_ms: float
    model_used: str
    mode: Literal["live", "demo"]
    steps: List[ExecutionStepSummary] = Field(default_factory=list)


class ResearchResponse(BaseModel):
    query: str
    route: Literal["NUMERIC", "NARRATIVE", "MIXED", "INSUFFICIENT_EVIDENCE"]
    mode: Literal["live", "demo"]
    answer_summary: str
    claims: List[AnswerClaim] = Field(default_factory=list)
    evidence: List[EvidenceChunk] = Field(default_factory=list)
    calculation_receipt: Optional[CalculationReceipt] = None
    limitations: List[str] = Field(default_factory=list)
    insufficient_evidence: bool = False
    execution_trace: ExecutionTrace
    demo_label: Optional[str] = None
