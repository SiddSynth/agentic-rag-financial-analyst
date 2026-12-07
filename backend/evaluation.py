"""Honest evaluation reporting separating cached/simulated baselines from live local checks."""

from __future__ import annotations

import time
from typing import Any, Dict, List

import pandas as pd

from backend.calculator import execute_calculation, load_financials_df, parse_calculation_rule_based
from backend.corpus import DATA_DIR, detect_companies
from backend.rag_engine import classify_route_rule_based


def get_evaluation_report() -> Dict[str, Any]:
    eval_csv = DATA_DIR / "eval_results.csv"
    cached_rows: List[Dict[str, Any]] = []
    cached_summary = None

    if eval_csv.exists():
        df_eval = pd.read_csv(eval_csv)
        cached_rows = df_eval.to_dict(orient="records")
        cached_summary = {
            "mode_label": "Simulated / Cached Baseline (USE_LIVE_API = False)",
            "total_queries": int(len(df_eval)),
            "router_accuracy_pct": round(float(df_eval["router_correct"].mean() * 100), 1),
            "faithfulness_score": round(float(df_eval["faithfulness"].mean()), 4),
            "relevancy_score": round(float(df_eval["relevancy"].mean()), 4),
            "reported_avg_latency_s": round(float(df_eval["latency_seconds"].mean()), 2),
            "is_live_measured": False,
            "methodology_notes": [
                "The 25-query dataset in data/eval_results.csv was produced in simulation mode using cached answers and hardcoded per-query latency constants.",
                "Faithfulness in scripts/evaluate_system.py checks for bracketed source filename regexes ([source.html]) or numeric route presence—it is not an independent human or NLI entailment audit.",
                "Relevancy measures target keyword substring overlap rather than semantic completeness.",
            ],
        }

    # Measure deterministic local execution on the 12 numeric benchmark queries (actual wall-clock timings)
    numeric_benchmark = [
        ("What is Apple's revenue in 2023?", "383,285"),
        ("What was Microsoft's net income in fiscal year 2022?", "72,738"),
        ("What is NVIDIA's EPS in 2024?", "11.93"),
        ("Compare the revenue of Apple and Microsoft in 2023.", "211,915"),
        ("What is the net income growth rate for NVIDIA from 2023 to 2024?", "581.32%"),
        ("Which company had the highest operating income in 2022?", "Apple"),
        ("What was Microsoft's revenue in 2023 and what was its growth rate from 2022?", "6.88%"),
        ("What is Apple's net income in 2023?", "96,995"),
        ("Compare the EPS of Apple, Microsoft, and NVIDIA in their latest filings.", "11.93"),
        ("What was NVIDIA's operating income in 2024?", "32,972"),
        ("What is the combined revenue of Apple and Microsoft in 2022?", "592,598"),
        ("What was Apple's EPS growth from 2022 to 2023?", "0.33%"),
    ]

    df_fin = load_financials_df()
    live_numeric_checks = []
    t_start = time.perf_counter()
    passed_count = 0

    for query, expected_substr in numeric_benchmark:
        q0 = time.perf_counter()
        route = classify_route_rule_based(query)
        req = parse_calculation_rule_based(query, df_fin)
        receipt = execute_calculation(df_fin, req) if req else None
        q_ms = round((time.perf_counter() - q0) * 1000, 2)
        ok = (
            receipt is not None
            and receipt.status == "ok"
            and (
                expected_substr in receipt.result_formatted
                or expected_substr in receipt.summary_text
            )
        )
        if ok:
            passed_count += 1
        live_numeric_checks.append(
            {
                "query": query,
                "route": route,
                "operation": req.operation if req else None,
                "status": receipt.status if receipt else "parse_failed",
                "result": receipt.result_formatted if receipt else "",
                "passed": ok,
                "measured_ms": q_ms,
            }
        )

    total_numeric_ms = round((time.perf_counter() - t_start) * 1000, 2)

    return {
        "cached_baseline": cached_summary,
        "cached_rows": cached_rows,
        "live_deterministic_numeric_check": {
            "mode_label": "Live Measured Local Pandas Suite (No eval, 0 LLM calls)",
            "total_queries": len(numeric_benchmark),
            "passed": passed_count,
            "total_measured_ms": total_numeric_ms,
            "avg_measured_ms": round(total_numeric_ms / len(numeric_benchmark), 2),
            "checks": live_numeric_checks,
        },
        "known_limitations": [
            "Structured CSV (data/key_financials.csv) covers 4 annual metrics across 2 fiscal years per company (AAPL/MSFT: FY22–23; NVDA: FY23–24).",
            "Narrative HTML corpus covers one Form 10-K filing per company (Apple FY23, Microsoft FY23, NVIDIA FY24).",
            "Full end-to-end live Gemini routing and prose synthesis requires GOOGLE_API_KEY configured server-side; without it, the public deployment serves curated verified demo investigations alongside live deterministic Pandas calculations.",
            "Historical filings are static snapshots and do not include live market quotes, quarterly 10-Q updates, or investment ratings.",
        ],
    }
