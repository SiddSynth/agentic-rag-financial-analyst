"""FastAPI application for The Footnote — Evidence-First Financial Research."""

from __future__ import annotations

import os
import time
from collections import defaultdict, deque
from functools import lru_cache
from typing import Deque, Dict, List

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from backend.archive_service import get_archive_dossiers, search_filing_chunks
from backend.corpus import DB_DIR
from backend.demo_data import DEMO_CATALOG, run_demo_research
from backend.evaluation import get_evaluation_report
from backend.rag_engine import FootnoteResearchEngine
from backend.schemas import ResearchRequest, ResearchResponse

app = FastAPI(
    title="The Footnote — Agentic Financial Research API",
    version="1.0.0",
    description="Evidence-first financial research backend combining validated Pandas math and Hybrid RAG.",
)

# Restrict CORS via environment variable (defaults to local Next.js dev & Vercel preview/prod domains if configured)
raw_origins = os.environ.get(
    "CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000",
)
allowed_origins: List[str] = [o.strip() for o in raw_origins.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)

# Simple sliding-window rate limiter (30 requests / 60s per IP)
RATE_LIMIT_MAX = int(os.environ.get("RATE_LIMIT_MAX", "30"))
RATE_LIMIT_WINDOW_S = 60.0
_request_log: Dict[str, Deque[float]] = defaultdict(deque)


def _check_rate_limit(client_ip: str) -> None:
    now = time.monotonic()
    dq = _request_log[client_ip]
    while dq and now - dq[0] > RATE_LIMIT_WINDOW_S:
        dq.popleft()
    if len(dq) >= RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait a minute before submitting additional research queries.",
        )
    dq.append(now)


@lru_cache(maxsize=1)
def get_engine() -> FootnoteResearchEngine:
    return FootnoteResearchEngine()


@app.get("/api/health")
def health_check():
    api_key_present = bool(os.environ.get("GOOGLE_API_KEY"))
    chroma_ready = DB_DIR.exists() and any(DB_DIR.iterdir()) if DB_DIR.exists() else False
    return {
        "status": "ok",
        "product": "The Footnote",
        "live_llm_configured": api_key_present,
        "vector_index_ready": chroma_ready,
        "model": "gemini-2.5-flash" if api_key_present else "curated-demo + deterministic-pandas",
    }


@app.get("/api/archive")
def archive_overview():
    return get_archive_dossiers()


@app.get("/api/archive/{source}/chunks")
def archive_chunks(
    source: str,
    q: str = Query(default="", max_length=120),
    offset: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=25),
):
    try:
        return search_filing_chunks(source, query=q, offset=offset, limit=limit)
    except KeyError:
        raise HTTPException(status_code=404, detail=f"Filing '{source}' is not in the archive.")


@app.get("/api/demo-examples")
def demo_examples():
    return {"examples": DEMO_CATALOG}


@app.get("/api/evaluation")
def evaluation_report():
    return get_evaluation_report()


@app.post("/api/research", response_model=ResearchResponse)
def research_endpoint(payload: ResearchRequest, request: Request):
    client_ip = request.client.host if request.client else "unknown"
    _check_rate_limit(client_ip)

    engine = get_engine()
    wants_live = payload.mode == "live" or (payload.mode == "auto" and engine.has_api_key)

    if payload.mode == "live" and not engine.has_api_key:
        raise HTTPException(
            status_code=503,
            detail=(
                "Live Gemini research is unavailable because GOOGLE_API_KEY is not configured on the backend server. "
                "Switch to Demo Mode or configure GOOGLE_API_KEY to run live narrative synthesis."
            ),
        )

    if wants_live:
        try:
            return engine.research(payload.query, company_filter=payload.company_filter)
        except Exception as exc:
            raise HTTPException(
                status_code=502,
                detail=f"Live research execution failed: {str(exc)}",
            )

    # Demo / no-API-key path
    demo_res = run_demo_research(payload.query)
    if demo_res is not None:
        return demo_res

    # Graceful notice when a novel narrative query is submitted without a live model key
    return ResearchResponse(
        query=payload.query,
        route="INSUFFICIENT_EVIDENCE",
        mode="demo",
        demo_label="Demo Mode — Live Model Key Required",
        answer_summary=(
            "This open-ended narrative question is not in the pre-verified Demo Suite, and the backend does not have a live "
            "GOOGLE_API_KEY configured to synthesize new filing passages. You can inspect any of the curated Demo investigations, "
            "run any numeric calculation over Apple/Microsoft/NVIDIA's CSV metrics, or browse the raw 10-K chunks directly in The Archive."
        ),
        claims=[],
        evidence=[],
        calculation_receipt=None,
        limitations=[
            "Live narrative synthesis requires a configured FastAPI backend with GOOGLE_API_KEY.",
            "Numeric queries over revenue, net income, operating income, and EPS still execute deterministically in Demo Mode.",
        ],
        insufficient_evidence=True,
        execution_trace={
            "route": "INSUFFICIENT_EVIDENCE",
            "detected_companies": [],
            "retrieval_methods": ["Demo Suite Lookup", "Deterministic Pandas Parser"],
            "chunks_searched": 0,
            "chunks_returned": 0,
            "rrf_rankings": [],
            "processing_ms": 1.0,
            "model_used": "curated-demo",
            "mode": "demo",
            "steps": [
                {"step": "Mode Check", "detail": "GOOGLE_API_KEY not configured; checked curated demo suite & Pandas parser"},
                {"step": "Graceful Disclosure", "detail": "Returned honest insufficient-evidence state for uncached narrative prompt"},
            ],
        },
    )
