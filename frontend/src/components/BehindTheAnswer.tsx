"use client";

import React, { useState } from "react";
import type { ExecutionTrace } from "@/lib/types";

function PipelineDiagram({ trace }: { trace: ExecutionTrace }) {
  const isNumeric = trace.route === "NUMERIC";
  const isNarrative = trace.route === "NARRATIVE";
  const isMixed = trace.route === "MIXED";

  const activeStroke = "#7B252E";
  const idleStroke = "#C2B59E";
  const ink = "#29251F";
  const olive = "#526847";

  return (
    <div className="pipeline-svg-wrap">
      <svg
        viewBox="0 0 860 155"
        width="100%"
        style={{ minWidth: "660px", maxHeight: "170px", display: "block" }}
        role="img"
        aria-label={`Execution path diagram for ${trace.route} route`}
      >
        {/* Question -> Router */}
        <rect x="8" y="54" width="110" height="42" fill="#F8F4EA" stroke={ink} strokeWidth="1.2" />
        <text x="63" y="79" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          Question
        </text>

        <line x1="118" y1="75" x2="152" y2="75" stroke={ink} strokeWidth="1.4" />
        <polygon points="152,71 160,75 152,79" fill={ink} />

        <rect x="160" y="54" width="120" height="42" fill="#F8F4EA" stroke={activeStroke} strokeWidth="1.5" />
        <text x="220" y="72" textAnchor="middle" fontSize="11" fontFamily="IBM Plex Mono, monospace" fill={activeStroke}>
          Query Router
        </text>
        <text x="220" y="88" textAnchor="middle" fontSize="9.5" fontFamily="IBM Plex Mono, monospace" fill="#5A5348">
          [{trace.route}]
        </text>

        {/* Top Branch: Numeric / Pandas */}
        <path
          d="M 280 65 L 320 34 L 350 34"
          fill="none"
          stroke={isNumeric || isMixed ? olive : idleStroke}
          strokeWidth={isNumeric || isMixed ? "1.6" : "1"}
          strokeDasharray={isNumeric || isMixed ? undefined : "4 3"}
        />
        <rect
          x="350"
          y="14"
          width="175"
          height="40"
          fill={isNumeric || isMixed ? "rgba(82,104,71,0.09)" : "#F3EEE2"}
          stroke={isNumeric || isMixed ? olive : idleStroke}
          strokeWidth="1.3"
        />
        <text x="437" y="31" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          Structured CSV Data
        </text>
        <text x="437" y="45" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#5A5348">
          key_financials.csv
        </text>

        <line
          x1="525"
          y1="34"
          x2="555"
          y2="34"
          stroke={isNumeric || isMixed ? olive : idleStroke}
          strokeWidth="1.3"
        />
        <rect
          x="555"
          y="14"
          width="155"
          height="40"
          fill={isNumeric || isMixed ? "rgba(82,104,71,0.09)" : "#F3EEE2"}
          stroke={isNumeric || isMixed ? olive : idleStroke}
          strokeWidth="1.3"
        />
        <text x="632" y="31" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          Pandas Calculation
        </text>
        <text x="632" y="45" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#5A5348">
          Validated Schema (No eval)
        </text>

        {/* Bottom Branch: Narrative / Hybrid RAG */}
        <path
          d="M 280 85 L 320 116 L 350 116"
          fill="none"
          stroke={isNarrative || isMixed ? activeStroke : idleStroke}
          strokeWidth={isNarrative || isMixed ? "1.6" : "1"}
          strokeDasharray={isNarrative || isMixed ? undefined : "4 3"}
        />
        <rect
          x="350"
          y="96"
          width="175"
          height="40"
          fill={isNarrative || isMixed ? "rgba(123,37,46,0.07)" : "#F3EEE2"}
          stroke={isNarrative || isMixed ? activeStroke : idleStroke}
          strokeWidth="1.3"
        />
        <text x="437" y="113" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          Company Filter
        </text>
        <text x="437" y="127" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#5A5348">
          {trace.detected_companies.join(", ") || "All 10-K Filings"}
        </text>

        <line
          x1="525"
          y1="116"
          x2="555"
          y2="116"
          stroke={isNarrative || isMixed ? activeStroke : idleStroke}
          strokeWidth="1.3"
        />
        <rect
          x="555"
          y="96"
          width="155"
          height="40"
          fill={isNarrative || isMixed ? "rgba(123,37,46,0.07)" : "#F3EEE2"}
          stroke={isNarrative || isMixed ? activeStroke : idleStroke}
          strokeWidth="1.3"
        />
        <text x="632" y="113" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          BM25 + Vector + RRF
        </text>
        <text x="632" y="127" textAnchor="middle" fontSize="9" fontFamily="IBM Plex Mono, monospace" fill="#5A5348">
          k=60 · Grounded Brief
        </text>

        {/* Converge to Research Brief */}
        <path
          d="M 710 34 L 735 34 L 748 75"
          fill="none"
          stroke={isNumeric || isMixed ? olive : idleStroke}
          strokeWidth="1.4"
        />
        <path
          d="M 710 116 L 735 116 L 748 75"
          fill="none"
          stroke={isNarrative || isMixed ? activeStroke : idleStroke}
          strokeWidth="1.4"
        />
        <rect x="748" y="54" width="104" height="42" fill="#F8F4EA" stroke={ink} strokeWidth="1.5" />
        <text x="800" y="72" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          Research
        </text>
        <text x="800" y="86" textAnchor="middle" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fill={ink}>
          Brief
        </text>
      </svg>
    </div>
  );
}

export function BehindTheAnswer({ trace }: { trace: ExecutionTrace }) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        className="pipeline-toggle-btn"
        aria-expanded={open}
        aria-controls="behind-answer-panel"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Hide Execution Trace" : "Behind the Answer — Inspect Execution Path"}
      </button>

      {open && (
        <div id="behind-answer-panel" className="pipeline-panel">
          <PipelineDiagram trace={trace} />

          <div className="trace-meta-grid">
            <div>
              <span className="meta-kv-label">Selected Route</span>
              <span>{trace.route}</span>
            </div>
            <div>
              <span className="meta-kv-label">Detected Entities</span>
              <span>{trace.detected_companies.join(", ") || "Corpus-wide"}</span>
            </div>
            <div>
              <span className="meta-kv-label">Measured Duration</span>
              <span>{trace.processing_ms.toFixed(1)} ms</span>
            </div>
            <div>
              <span className="meta-kv-label">Engine / Model</span>
              <span>{trace.model_used}</span>
            </div>
            <div>
              <span className="meta-kv-label">Chunks Scanned / Kept</span>
              <span>
                {trace.chunks_searched} / {trace.chunks_returned}
              </span>
            </div>
          </div>

          {trace.steps.length > 0 && (
            <div style={{ marginTop: "0.9rem" }}>
              <span className="meta-kv-label" style={{ marginBottom: "0.35rem" }}>
                Observable Execution Steps
              </span>
              <ol style={{ margin: 0, paddingLeft: "1.2rem", fontSize: "0.86rem" }}>
                {trace.steps.map((s, idx) => (
                  <li key={idx} style={{ marginBottom: "0.2rem" }}>
                    <strong>{s.step}:</strong> {s.detail}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {trace.rrf_rankings.length > 0 && (
            <div className="receipt-table-wrap" style={{ marginTop: "0.9rem", marginBottom: 0 }}>
              <table className="editorial-table">
                <caption>Reciprocal Rank Fusion (k=60) Retrieval Trace</caption>
                <thead>
                  <tr>
                    <th scope="col">Chunk ID</th>
                    <th scope="col">Company</th>
                    <th scope="col" className="num">
                      BM25 Rank
                    </th>
                    <th scope="col" className="num">
                      Vector Rank
                    </th>
                    <th scope="col" className="num">
                      RRF Score
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {trace.rrf_rankings.map((r) => (
                    <tr key={r.chunk_id}>
                      <td className="tabular">{r.chunk_id}</td>
                      <td>{r.company}</td>
                      <td className="num">{r.bm25_rank ?? "—"}</td>
                      <td className="num">{r.vector_rank ?? "—"}</td>
                      <td className="num">{r.rrf_score.toFixed(5)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
