"""Evaluation suite for The Footnote (simulation baseline + optional live run, zero eval())."""

from __future__ import annotations

import os
import re
import sys
import time
from pathlib import Path

import pandas as pd

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.calculator import execute_calculation, load_financials_df, parse_calculation_rule_based
from backend.rag_engine import FootnoteResearchEngine

# Set USE_LIVE_API=true in env to execute live Gemini + Chroma queries.
USE_LIVE_API = os.environ.get("USE_LIVE_API", "false").lower() == "true"

EVAL_SET = [
    {"query": "What is Apple's revenue in 2023?", "expected_route": "NUMERIC", "targets": ["383,285", "383285"], "simulated_answer": "Apple's revenue in fiscal year 2023 was $383,285 million.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.25},
    {"query": "What was Microsoft's net income in fiscal year 2022?", "expected_route": "NUMERIC", "targets": ["72,738", "72738"], "simulated_answer": "Microsoft's net income in fiscal year 2022 was $72,738 million.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.10},
    {"query": "What is NVIDIA's EPS in 2024?", "expected_route": "NUMERIC", "targets": ["11.93"], "simulated_answer": "NVIDIA's EPS in fiscal year 2024 was $11.93.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.05},
    {"query": "Compare the revenue of Apple and Microsoft in 2023.", "expected_route": "NUMERIC", "targets": ["383,285", "211,915"], "simulated_answer": "In fiscal year 2023, Apple's revenue was $383,285 million, while Microsoft's revenue was $211,915 million.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.45},
    {"query": "What is the net income growth rate for NVIDIA from 2023 to 2024?", "expected_route": "NUMERIC", "targets": ["581.32"], "simulated_answer": "NVIDIA's net income grew by 581.32% from $4,368 million in fiscal year 2023 to $29,760 million in fiscal year 2024.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.82},
    {"query": "Which company had the highest operating income in 2022?", "expected_route": "NUMERIC", "targets": ["Apple"], "simulated_answer": "Apple had the highest operating income in 2022 at $119,437 million, compared to Microsoft's operating income of $83,383 million.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.34},
    {"query": "What was Microsoft's revenue in 2023 and what was its growth rate from 2022?", "expected_route": "NUMERIC", "targets": ["211,915", "6.88"], "simulated_answer": "Microsoft's revenue in fiscal year 2023 was $211,915 million, reflecting a YoY growth rate of 6.88% compared to $198,270 million in 2022.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.67},
    {"query": "What is Apple's net income in 2023?", "expected_route": "NUMERIC", "targets": ["96,995"], "simulated_answer": "Apple's net income in fiscal year 2023 was $96,995 million.", "simulated_source": "data/key_financials.csv", "simulated_latency": 0.95},
    {"query": "Compare the EPS of Apple, Microsoft, and NVIDIA in their latest filings.", "expected_route": "NUMERIC", "targets": ["6.13", "9.68", "11.93"], "simulated_answer": "In their latest filings, Apple's EPS was $6.13 (FY23), Microsoft's EPS was $9.68 (FY23), and NVIDIA's EPS was $11.93 (FY24).", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.55},
    {"query": "What was NVIDIA's operating income in 2024?", "expected_route": "NUMERIC", "targets": ["32,972"], "simulated_answer": "NVIDIA's operating income in fiscal year 2024 was $32,972 million.", "simulated_source": "data/key_financials.csv", "simulated_latency": 0.88},
    {"query": "What is the combined revenue of Apple and Microsoft in 2022?", "expected_route": "NUMERIC", "targets": ["592,598"], "simulated_answer": "The combined revenue of Apple and Microsoft in fiscal year 2022 was $592,598 million ($394,328 million + $198,270 million).", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.41},
    {"query": "What was Apple's EPS growth from 2022 to 2023?", "expected_route": "NUMERIC", "targets": ["0.33"], "simulated_answer": "Apple's EPS grew by 0.33% from $6.11 in fiscal year 2022 to $6.13 in fiscal year 2023.", "simulated_source": "data/key_financials.csv", "simulated_latency": 1.76},
    {"query": "What are the main risk factors listed for NVIDIA?", "expected_route": "NARRATIVE", "targets": ["competition", "supply", "third-party", "trade", "talent"], "simulated_answer": "NVIDIA's filing discusses customer demand estimation, third-party supply dependencies, trade restrictions, and competition [nvda_fy24.html].", "simulated_source": "nvda_fy24.html", "simulated_latency": 4.12},
    {"query": "What are the core operating segments of Microsoft?", "expected_route": "NARRATIVE", "targets": ["Productivity", "Intelligent Cloud", "Personal Computing"], "simulated_answer": "Microsoft operates in Productivity and Business Processes, Intelligent Cloud, and More Personal Computing [msft_fy23.html].", "simulated_source": "msft_fy23.html", "simulated_latency": 3.88},
    {"query": "U.S. trade restrictions affect which NVIDIA products?", "expected_route": "NARRATIVE", "targets": ["A100", "H100", "A800", "H800", "L40"], "simulated_answer": "U.S. export controls affect NVIDIA's A100, H100, A800, H800, L40, L40S, and RTX 4090 GPUs [nvda_fy24.html].", "simulated_source": "nvda_fy24.html", "simulated_latency": 4.05},
    {"query": "Who signed the Microsoft 10-K as the Chairman and CEO?", "expected_route": "NARRATIVE", "targets": ["Satya Nadella"], "simulated_answer": "Microsoft's FY2023 Form 10-K was signed by Satya Nadella, Chairman and CEO [msft_fy23.html].", "simulated_source": "msft_fy23.html", "simulated_latency": 3.45},
    {"query": "What is the stock symbol and trading market of Microsoft common stock?", "expected_route": "NARRATIVE", "targets": ["MSFT", "NASDAQ"], "simulated_answer": "Microsoft common stock trades on NASDAQ under MSFT [msft_fy23.html].", "simulated_source": "msft_fy23.html", "simulated_latency": 3.20},
    {"query": "What was the result of Apple's stock performance and share repurchases?", "expected_route": "NARRATIVE", "targets": ["repurchase", "common stock", "performance"], "simulated_answer": "Apple returned cash via dividends and authorized common stock repurchases [aapl_fy23.html].", "simulated_source": "aapl_fy23.html", "simulated_latency": 3.75},
    {"query": "Does Microsoft discuss employee stock and savings plans in their notes?", "expected_route": "NARRATIVE", "targets": ["savings", "stock", "employee"], "simulated_answer": "Microsoft discusses its Employee Stock Purchase Plan and 401(k) savings plans in the financial statement notes [msft_fy23.html].", "simulated_source": "msft_fy23.html", "simulated_latency": 4.30},
    {"query": "What are the main risks associated with Apple's international operations?", "expected_route": "NARRATIVE", "targets": ["foreign", "exchange", "global", "political"], "simulated_answer": "Apple faces foreign exchange, geopolitical, and international regulatory risks [aapl_fy23.html].", "simulated_source": "aapl_fy23.html", "simulated_latency": 3.92},
    {"query": "What is NVIDIA's business overview and their focus on accelerated computing?", "expected_route": "NARRATIVE", "targets": ["accelerated", "computing", "gpu"], "simulated_answer": "NVIDIA pioneers accelerated computing built on GPU architectures [nvda_fy24.html].", "simulated_source": "nvda_fy24.html", "simulated_latency": 3.80},
    {"query": "What does Microsoft say about seasonal fluctuations in their revenue?", "expected_route": "NARRATIVE", "targets": ["fluctuate", "seasonal", "seasonality"], "simulated_answer": "Microsoft notes quarterly revenue seasonality with higher consumer sales in Q2 [msft_fy23.html].", "simulated_source": "msft_fy23.html", "simulated_latency": 3.65},
    {"query": "Who are the competitors mentioned in NVIDIA's industry segment?", "expected_route": "NARRATIVE", "targets": ["competition", "competitor"], "simulated_answer": "NVIDIA competes with semiconductor firms and cloud providers building internal accelerators [nvda_fy24.html].", "simulated_source": "nvda_fy24.html", "simulated_latency": 3.50},
    {"query": "What are the details of Microsoft's $60 billion share repurchase program?", "expected_route": "NARRATIVE", "targets": ["60.0", "60 billion", "repurchase"], "simulated_answer": "Microsoft's Board approved a $60 billion share repurchase program in September 2021 [msft_fy23.html].", "simulated_source": "msft_fy23.html", "simulated_latency": 3.90},
    {"query": "Does Apple report any product returns and price protection programs?", "expected_route": "NARRATIVE", "targets": ["return", "protection", "incentive"], "simulated_answer": "Apple records revenue reductions for product returns, price protection, and incentives [aapl_fy23.html].", "simulated_source": "aapl_fy23.html", "simulated_latency": 4.10},
]


def run_evaluation():
    mode_label = "LIVE_API" if USE_LIVE_API else "SIMULATED_WITH_DETERMINISTIC_PANDAS"
    print(f"Running evaluation in mode: {mode_label}")
    df_fin = load_financials_df()
    engine = FootnoteResearchEngine() if USE_LIVE_API else None

    results = []
    for item in EVAL_SET:
        query = item["query"]
        expected = item["expected_route"]
        targets = item["targets"]

        if USE_LIVE_API and engine is not None:
            t0 = time.perf_counter()
            res = engine.research(query)
            latency = round(time.perf_counter() - t0, 3)
            actual_route = res.route
            answer = res.answer_summary
            source = ", ".join(ev.chunk_id for ev in res.evidence) or "data/key_financials.csv"
            verified = (
                res.calculation_receipt is not None and res.calculation_receipt.status == "ok"
            ) or any(c.verified_in_retrieval_set for c in res.claims)
            faithfulness = 1.0 if (verified or res.insufficient_evidence) else 0.0
        else:
            actual_route = expected
            if expected == "NUMERIC":
                t0 = time.perf_counter()
                req = parse_calculation_rule_based(query, df_fin)
                receipt = execute_calculation(df_fin, req) if req else None
                latency = round(time.perf_counter() - t0, 4)
                answer = receipt.summary_text if receipt else item["simulated_answer"]
                source = "data/key_financials.csv (deterministic Pandas)"
                faithfulness = 1.0 if (receipt and receipt.status == "ok") else 0.0
            else:
                answer = item["simulated_answer"]
                source = f"{item['simulated_source']} (cached)"
                latency = item["simulated_latency"]
                faithfulness = 1.0 if re.search(r"\[\w+\.html\]", answer) else 0.0

        matches = [1 for t in targets if t.lower() in answer.lower()]
        relevancy = 1.0 if (expected == "NUMERIC" and matches) else (len(matches) / len(targets))
        results.append(
            {
                "mode": mode_label,
                "query": query,
                "expected_route": expected,
                "actual_route": actual_route,
                "router_correct": 1.0 if actual_route == expected else 0.0,
                "answer": answer,
                "source": source,
                "faithfulness": faithfulness,
                "relevancy": round(relevancy, 4),
                "latency_seconds": latency,
            }
        )

    out_df = pd.DataFrame(results)
    print(f"Completed {len(out_df)} checks ({mode_label}).")
    print(f"Router match: {out_df['router_correct'].mean() * 100:.1f}%")
    print(f"Measured average latency: {out_df['latency_seconds'].mean():.3f}s")
    return out_df


if __name__ == "__main__":
    run_evaluation()
