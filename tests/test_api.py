"""FastAPI integration tests for The Footnote backend."""

from __future__ import annotations

import os
from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_health_endpoint():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["product"] == "The Footnote"


def test_archive_and_chunks_endpoint():
    res = client.get("/api/archive")
    assert res.status_code == 200
    body = res.json()
    assert body["is_live_market_data"] is False
    assert len(body["dossiers"]) == 3

    chunk_res = client.get("/api/archive/nvda_fy24.html/chunks?q=Hopper&limit=3")
    assert chunk_res.status_code == 200
    c_body = chunk_res.json()
    assert c_body["total_matching"] > 0
    assert c_body["chunks"][0]["chunk_id"].startswith("nvda_fy24::chunk_")

    missing_res = client.get("/api/archive/tsla_fy24.html/chunks")
    assert missing_res.status_code == 404


def test_evaluation_endpoint_honest_reporting():
    res = client.get("/api/evaluation")
    assert res.status_code == 200
    body = res.json()
    assert body["cached_baseline"]["is_live_measured"] is False
    assert body["live_deterministic_numeric_check"]["total_queries"] == 12
    assert body["live_deterministic_numeric_check"]["passed"] == 12


def test_research_demo_numeric_and_mixed():
    num_res = client.post(
        "/api/research",
        json={"query": "Compare Apple and Microsoft's FY2023 revenue.", "mode": "demo"},
    )
    assert num_res.status_code == 200
    num_body = num_res.json()
    assert num_body["route"] == "NUMERIC"
    assert num_body["mode"] == "demo"
    assert num_body["calculation_receipt"]["status"] == "ok"
    assert len(num_body["calculation_receipt"]["chart_data"]["series"]) == 2

    mixed_res = client.post(
        "/api/research",
        json={
            "query": "How much did NVIDIA's revenue grow between FY2023 and FY2024, and what factors contributed to that growth?",
            "mode": "demo",
        },
    )
    assert mixed_res.status_code == 200
    mixed_body = mixed_res.json()
    assert mixed_body["route"] == "MIXED"
    assert "+125.85%" in mixed_body["calculation_receipt"]["result_formatted"]
    assert len(mixed_body["evidence"]) == 2
    assert all(c["verified_in_retrieval_set"] for c in mixed_body["claims"])


def test_research_demo_out_of_scope_and_validation():
    oos = client.post(
        "/api/research",
        json={"query": "What is Tesla's stock price today?", "mode": "demo"},
    )
    assert oos.status_code == 200
    assert oos.json()["insufficient_evidence"] is True
    assert oos.json()["route"] == "INSUFFICIENT_EVIDENCE"

    bad = client.post("/api/research", json={"query": "ab", "mode": "demo"})
    assert bad.status_code == 422


def test_live_mode_without_api_key_returns_503(monkeypatch):
    monkeypatch.delenv("GOOGLE_API_KEY", raising=False)
    res = client.post(
        "/api/research",
        json={"query": "What risks does NVIDIA discuss?", "mode": "live"},
    )
    assert res.status_code == 503
