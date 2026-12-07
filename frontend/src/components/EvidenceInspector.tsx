"use client";

import React from "react";
import type { EvidenceChunk } from "@/lib/types";

function HighlightedPassage({ text, terms }: { text: string; terms: string[] }) {
  const cleanTerms = terms
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)
    .slice(0, 10);

  if (cleanTerms.length === 0) {
    return <>{text}</>;
  }

  const escaped = cleanTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, idx) => {
        const isMatch = cleanTerms.some((t) => t.toLowerCase() === part.toLowerCase());
        if (isMatch) {
          return (
            <mark key={idx} className="evidence-highlight">
              {part}
            </mark>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

interface EvidenceInspectorProps {
  evidence: EvidenceChunk | null;
  totalEvidenceCount: number;
  onSelectIndex?: (citationNum: number) => void;
  allEvidence?: EvidenceChunk[];
  onCloseMobile?: () => void;
}

export function EvidenceInspector({
  evidence,
  totalEvidenceCount,
  onSelectIndex,
  allEvidence = [],
  onCloseMobile,
}: EvidenceInspectorProps) {
  if (!evidence) {
    return (
      <div className="evidence-empty">
        <div className="evidence-margin-head">
          <h2 className="evidence-margin-title">Follow the Footnote</h2>
          <span className="tabular" style={{ fontSize: "0.75rem", color: "var(--ink-muted)" }}>
            MARGIN INSPECTOR
          </span>
        </div>
        <p style={{ fontSize: "0.94rem", color: "var(--ink-muted)", marginTop: "0.9rem" }}>
          {totalEvidenceCount > 0
            ? "Select any numbered citation [1] in the research brief to inspect the exact SEC filing passage, chunk identifier, and retrieval rank."
            : "This research brief relies on structured financial statement rows or reached a corpus boundary; no filing prose chunks are attached."}
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="evidence-margin-head">
        <h2 className="evidence-margin-title">
          Footnote [{evidence.citation_number ?? "—"}]
        </h2>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span
            className={`evidence-support-tag ${
              evidence.support_status === "mapped_to_claim" ? "is-mapped" : ""
            }`}
          >
            {evidence.support_status === "mapped_to_claim"
              ? "Claim Verified"
              : "Context Only"}
          </span>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close evidence drawer"
              style={{
                border: "1px solid var(--ink)",
                background: "var(--paper)",
                color: "var(--ink)",
                fontFamily: "var(--font-mono), monospace",
                fontSize: "0.75rem",
                padding: "0.25rem 0.6rem",
                minHeight: "34px",
                cursor: "pointer",
              }}
            >
              Close
            </button>
          )}
        </div>
      </div>

      {allEvidence.length > 1 && onSelectIndex && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.35rem",
            marginTop: "0.75rem",
          }}
          aria-label="Switch cited footnote"
        >
          {allEvidence.map((item) => {
            const num = item.citation_number ?? 0;
            const active = item.chunk_id === evidence.chunk_id;
            return (
              <button
                key={item.chunk_id}
                type="button"
                onClick={() => onSelectIndex(num)}
                className={`footnote-btn ${active ? "is-active" : ""}`}
                style={{ verticalAlign: "baseline", marginLeft: 0 }}
                aria-pressed={active}
              >
                [{num}] {item.ticker}
              </button>
            );
          })}
        </div>
      )}

      <dl className="evidence-meta-list">
        <div>
          <dt className="meta-kv-label">Company &amp; Fiscal Year</dt>
          <dd style={{ margin: 0 }}>
            {evidence.company} ({evidence.ticker}) · FY{evidence.fiscal_year}
          </dd>
        </div>
        <div>
          <dt className="meta-kv-label">Filing Source</dt>
          <dd style={{ margin: 0 }}>
            {evidence.filing_type} · {evidence.source}
          </dd>
        </div>
        <div>
          <dt className="meta-kv-label">Stable Chunk ID</dt>
          <dd style={{ margin: 0, color: "var(--oxblood)" }}>{evidence.chunk_id}</dd>
        </div>
        <div>
          <dt className="meta-kv-label">Hybrid RRF Rank</dt>
          <dd style={{ margin: 0 }}>
            RRF {evidence.rrf_score.toFixed(5)}
            {evidence.bm25_rank ? ` · BM25 #${evidence.bm25_rank}` : ""}
            {evidence.vector_rank ? ` · Vec #${evidence.vector_rank}` : ""}
          </dd>
        </div>
      </dl>

      <div className="evidence-passage" tabIndex={0} aria-label="Retrieved filing excerpt">
        <HighlightedPassage text={evidence.text} terms={evidence.highlight_terms} />
      </div>

      <div className="evidence-footer-links">
        <span style={{ color: "var(--olive)" }}>
          Source: Verbatim SEC Filing Excerpt
        </span>
        {evidence.sec_url && (
          <a
            href={evidence.sec_url}
            target="_blank"
            rel="noopener noreferrer"
            className="sec-link"
          >
            Original SEC 10-K ↗
          </a>
        )}
      </div>
    </div>
  );
}
