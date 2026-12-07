"use client";

import React from "react";
import type { EvaluationReport } from "@/lib/types";

export function EngineEvaluationView({
  report,
  backendConnected,
}: {
  report: EvaluationReport;
  backendConnected: boolean;
}) {
  const cached = report.cached_baseline;
  const liveNum = report.live_deterministic_numeric_check;

  return (
    <section aria-labelledby="engine-heading" style={{ paddingTop: "1.5rem" }}>
      <div style={{ borderBottom: "2px solid var(--ink)", paddingBottom: "0.9rem" }}>
        <div
          className="tabular"
          style={{ fontSize: "0.75rem", color: "var(--oxblood)", letterSpacing: "0.06em", textTransform: "uppercase" }}
        >
          Architecture, Corrections &amp; Evaluation Transparency
        </div>
        <h2
          id="engine-heading"
          style={{
            margin: "0.3rem 0 0.4rem",
            fontFamily: "var(--font-editorial), Georgia, serif",
            fontSize: "2rem",
            fontWeight: 500,
          }}
        >
          About the Research Engine
        </h2>
        <p style={{ margin: 0, color: "var(--ink-muted)", maxWidth: "74ch" }}>
          The Footnote is a hybrid financial research system built around structured Pandas computation,
          BM25 lexical search, dense vector embeddings (<code className="tabular">all-MiniLM-L6-v2</code> in ChromaDB),
          and Reciprocal Rank Fusion (<code className="tabular">k=60</code>).
        </p>
      </div>

      {/* Engineering corrections */}
      <div className="brief-section">
        <h3 className="brief-section-heading">I. Architectural &amp; Safety Upgrades</h3>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "1rem",
          }}
        >
          <div style={{ border: "1px solid var(--parchment)", background: "var(--paper-tint)", padding: "1rem" }}>
            <div className="tabular" style={{ fontSize: "0.74rem", color: "var(--olive)" }}>
              01 · ZERO EVAL() EXECUTION
            </div>
            <h4 style={{ margin: "0.3rem 0", fontFamily: "var(--font-editorial), Georgia, serif", fontSize: "1.15rem" }}>
              Validated Pandas Schema
            </h4>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--ink-muted)" }}>
              Replaced LLM-generated <code className="tabular">eval()</code> expressions with a Pydantic-validated{" "}
              <code className="tabular">CalculationRequest</code> supporting lookup, compare, yoy_growth, sum,
              difference, ratio, and ranking with division-by-zero and missing-year guards.
            </p>
          </div>

          <div style={{ border: "1px solid var(--parchment)", background: "var(--paper-tint)", padding: "1rem" }}>
            <div className="tabular" style={{ fontSize: "0.74rem", color: "var(--oxblood)" }}>
              02 · MULTI-COMPANY ISOLATION
            </div>
            <h4 style={{ margin: "0.3rem 0", fontFamily: "var(--font-editorial), Georgia, serif", fontSize: "1.15rem" }}>
              Per-Entity Retrieval &amp; Chunk-ID RRF
            </h4>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--ink-muted)" }}>
              Replaced single-branch <code className="tabular">if/elif</code> company detection with full-entity
              extraction, independent per-filing hybrid search, and RRF keyed by stable{" "}
              <code className="tabular">chunk_id</code> so identical boilerplate across filings never collapses.
            </p>
          </div>

          <div style={{ border: "1px solid var(--parchment)", background: "var(--paper-tint)", padding: "1rem" }}>
            <div className="tabular" style={{ fontSize: "0.74rem", color: "var(--ink)" }}>
              03 · MIXED ROUTES &amp; CITATIONS
            </div>
            <h4 style={{ margin: "0.3rem 0", fontFamily: "var(--font-editorial), Georgia, serif", fontSize: "1.15rem" }}>
              Dual-Path Synthesis &amp; Validation
            </h4>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--ink-muted)" }}>
              Added a validated <code className="tabular">MIXED</code> route combining Pandas receipts with filing
              excerpts, plus programmatic verification stripping any citation index outside the returned chunk set.
            </p>
          </div>
        </div>
      </div>

      {/* Honest Evaluation */}
      <div className="brief-section">
        <h3 className="brief-section-heading">II. Honest Benchmark Disclosure</h3>

        {cached && (
          <div style={{ marginBottom: "1.75rem" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", marginBottom: "0.5rem" }}>
              <span className="mode-stamp">{cached.mode_label}</span>
              <span className="tabular" style={{ fontSize: "0.75rem", color: "var(--oxblood)" }}>
                NOT LIVE PRODUCTION TELEMETRY
              </span>
            </div>

            <div className="eval-metrics-row">
              <div className="eval-metric-cell">
                <div className="meta-kv-label">Simulated Benchmark Set</div>
                <div className="eval-metric-num">{cached.total_queries} queries</div>
              </div>
              <div className="eval-metric-cell">
                <div className="meta-kv-label">Simulated Router Match</div>
                <div className="eval-metric-num">{cached.router_accuracy_pct}%</div>
              </div>
              <div className="eval-metric-cell">
                <div className="meta-kv-label">Regex Citation Check</div>
                <div className="eval-metric-num">{(cached.faithfulness_score * 100).toFixed(0)}%</div>
              </div>
              <div className="eval-metric-cell">
                <div className="meta-kv-label">Keyword Overlap</div>
                <div className="eval-metric-num">{(cached.relevancy_score * 100).toFixed(0)}%</div>
              </div>
            </div>

            <div className="limitations-box">
              <strong>Methodology &amp; Audit Notes:</strong>
              <ul>
                {cached.methodology_notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", alignItems: "center", marginBottom: "0.75rem" }}>
            <span className={`mode-stamp ${backendConnected ? "is-live" : ""}`}>
              {liveNum.mode_label}
            </span>
            {backendConnected && (
              <span className="tabular" style={{ fontSize: "0.78rem", color: "var(--olive)" }}>
                {liveNum.passed}/{liveNum.total_queries} passed · Measured Avg {liveNum.avg_measured_ms} ms
              </span>
            )}
          </div>

          {liveNum.checks.length > 0 ? (
            <div className="receipt-table-wrap">
              <table className="editorial-table">
                <caption>Live Local Pandas Benchmark Execution (Actual Wall-Clock Timings)</caption>
                <thead>
                  <tr>
                    <th scope="col">Benchmark Query</th>
                    <th scope="col">Operation</th>
                    <th scope="col">Computed Result</th>
                    <th scope="col" className="num">Status</th>
                    <th scope="col" className="num">Measured (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {liveNum.checks.map((chk, idx) => (
                    <tr key={idx}>
                      <td>{chk.query}</td>
                      <td className="tabular">{chk.operation}</td>
                      <td className="tabular">{chk.result}</td>
                      <td className="num" style={{ color: chk.passed ? "var(--olive)" : "var(--oxblood)" }}>
                        {chk.passed ? "PASS" : "FAIL"}
                      </td>
                      <td className="num">{chk.measured_ms.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p style={{ fontSize: "0.92rem", color: "var(--ink-muted)" }}>
              Connect the local or hosted FastAPI backend to execute live wall-clock Pandas benchmark timings on demand.
            </p>
          )}
        </div>
      </div>

      <div className="brief-section" style={{ borderBottom: "none" }}>
        <h3 className="brief-section-heading">III. Known System Limitations</h3>
        <ul style={{ margin: 0, paddingLeft: "1.2rem", color: "var(--ink-muted)", fontSize: "0.94rem" }}>
          {report.known_limitations.map((item, idx) => (
            <li key={idx} style={{ marginBottom: "0.4rem" }}>
              {item}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
