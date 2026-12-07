"use client";

import React, { useState } from "react";
import { getFilingChunks } from "@/lib/api";
import { STATIC_VERBATIM_EVIDENCE } from "@/lib/staticDemo";
import type { ArchiveDossier, ArchiveOverview, FilingChunkItem, TickerName } from "@/lib/types";

interface ArchiveViewProps {
  archive: ArchiveOverview;
  backendConnected: boolean;
  onInvestigateCompany: (ticker: TickerName, suggestedPrompt: string) => void;
}

const COMPANY_DEFAULT_PROMPTS: Record<TickerName, string> = {
  AAPL: "Compare Apple's FY2022 and FY2023 revenue and discuss its competition and international risks.",
  MSFT: "What are Microsoft's operating segments?",
  NVDA: "How much did NVIDIA's revenue grow between FY2023 and FY2024, and what factors contributed to that growth?",
};

function DossierChunkBrowser({
  dossier,
  backendConnected,
}: {
  dossier: ArchiveDossier;
  backendConnected: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const [loading, setLoading] = useState(false);
  const [chunks, setChunks] = useState<FilingChunkItem[]>([]);
  const [totalMatching, setTotalMatching] = useState<number>(0);

  const loadChunks = async (search: string) => {
    setLoading(true);
    const res = await getFilingChunks(dossier.source, search, 0, 5);
    if (res.fromBackend) {
      setChunks(res.chunks);
      setTotalMatching(res.total_matching);
    } else {
      const staticItems = Object.values(STATIC_VERBATIM_EVIDENCE)
        .filter((item) => item.source === dossier.source)
        .filter((item) => !search.trim() || item.text.toLowerCase().includes(search.toLowerCase()))
        .map((item, idx) => ({
          chunk_id: item.chunk_id,
          chunk_index: idx,
          source: item.source,
          company: item.company,
          ticker: item.ticker,
          fiscal_year: item.fiscal_year,
          filing_type: item.filing_type,
          sec_url: item.sec_url,
          text: item.text,
        }));
      setChunks(staticItems);
      setTotalMatching(staticItems.length);
    }
    setLoading(false);
  };

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next && chunks.length === 0) {
      void loadChunks("");
    }
  };

  return (
    <div style={{ marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px solid var(--parchment)" }}>
      <button
        type="button"
        className="pipeline-toggle-btn"
        aria-expanded={open}
        onClick={handleToggle}
      >
        {open ? "Hide Filing Passage Browser" : `Inspect Filing Chunks (${dossier.chunk_count ?? "—"} indexed)`}
      </button>

      {open && (
        <div style={{ marginTop: "0.85rem" }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadChunks(filterText);
            }}
            style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}
          >
            <label htmlFor={`chunk-search-${dossier.ticker}`} className="visually-hidden">
              Filter passages in {dossier.company} filing
            </label>
            <input
              id={`chunk-search-${dossier.ticker}`}
              type="search"
              className="query-input"
              style={{ flex: "1 1 240px", minHeight: "40px", fontSize: "0.9rem" }}
              placeholder={
                backendConnected
                  ? `Search ${dossier.source} chunks (e.g. Hopper, Azure, iPhone)...`
                  : `Filter curated ${dossier.source} excerpts...`
              }
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
            />
            <button
              type="submit"
              className="query-submit-btn"
              style={{ minHeight: "40px", padding: "0 1rem" }}
            >
              Filter
            </button>
          </form>

          {loading ? (
            <p className="tabular" style={{ fontSize: "0.82rem", color: "var(--ink-muted)" }}>
              Loading passages from {dossier.source}...
            </p>
          ) : chunks.length === 0 ? (
            <p style={{ fontSize: "0.88rem", color: "var(--ink-muted)" }}>
              No passages matched that filter{!backendConnected ? " in the standalone demo excerpts" : ""}.
            </p>
          ) : (
            <div>
              <p className="tabular" style={{ fontSize: "0.74rem", color: "var(--ink-muted)", marginBottom: "0.6rem" }}>
                Showing {chunks.length} of {totalMatching} matching chunks
                {!backendConnected ? " (standalone curated subset; connect FastAPI backend to browse all chunks)" : ""}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                {chunks.map((c) => (
                  <article
                    key={c.chunk_id}
                    style={{
                      border: "1px solid var(--parchment)",
                      background: "var(--paper)",
                      padding: "0.75rem 0.9rem",
                    }}
                  >
                    <div
                      className="tabular"
                      style={{
                        fontSize: "0.74rem",
                        color: "var(--oxblood)",
                        marginBottom: "0.35rem",
                      }}
                    >
                      {c.chunk_id} · {c.source}
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontFamily: "var(--font-editorial), Georgia, serif",
                        fontSize: "0.94rem",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {c.text}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ArchiveView({
  archive,
  backendConnected,
  onInvestigateCompany,
}: ArchiveViewProps) {
  return (
    <section aria-labelledby="archive-heading" className="archive-grid">
      <div style={{ borderBottom: "2px solid var(--ink)", paddingBottom: "0.9rem" }}>
        <div
          className="tabular"
          style={{ fontSize: "0.75rem", color: "var(--oxblood)", letterSpacing: "0.06em", textTransform: "uppercase" }}
        >
          Document Archive · Historical SEC Filings Only (No Live Market Quotes or Uploads)
        </div>
        <h2
          id="archive-heading"
          style={{
            margin: "0.3rem 0 0.4rem",
            fontFamily: "var(--font-editorial), Georgia, serif",
            fontSize: "2rem",
            fontWeight: 500,
          }}
        >
          Indexed Corporate Dossiers
        </h2>
        <p style={{ margin: 0, color: "var(--ink-muted)", maxWidth: "72ch" }}>
          {archive.corpus_scope} Embedding model: <code className="tabular">{archive.embedding_model}</code> · Total
          parsed prose chunks: <span className="tabular">{archive.total_chunks.toLocaleString("en-US")}</span>.
        </p>
      </div>

      {archive.dossiers.map((dossier) => (
        <article key={dossier.source} className="archive-dossier">
          <div className="archive-dossier-head">
            <div>
              <span className="tabular" style={{ fontSize: "0.76rem", color: "var(--oxblood)" }}>
                {dossier.ticker} · CIK {dossier.cik} · {dossier.filing_type}
              </span>
              <h3
                style={{
                  margin: "0.15rem 0 0",
                  fontFamily: "var(--font-editorial), Georgia, serif",
                  fontSize: "1.55rem",
                  fontWeight: 600,
                }}
              >
                {dossier.company} — FY{dossier.filing_fiscal_year} Filing
              </h3>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "center" }}>
              <a
                href={dossier.sec_url}
                target="_blank"
                rel="noopener noreferrer"
                className="sec-link tabular"
                style={{ fontSize: "0.78rem" }}
              >
                SEC EDGAR Filing ↗
              </a>
              <button
                type="button"
                className="query-submit-btn"
                style={{ minHeight: "38px", padding: "0 0.9rem", fontSize: "0.75rem" }}
                onClick={() =>
                  onInvestigateCompany(dossier.ticker, COMPANY_DEFAULT_PROMPTS[dossier.ticker])
                }
              >
                Investigate {dossier.ticker} →
              </button>
            </div>
          </div>

          <dl className="trace-meta-grid" style={{ borderTop: "none", paddingTop: 0, marginTop: "0.9rem" }}>
            <div>
              <dt className="meta-kv-label">Source File</dt>
              <dd style={{ margin: 0 }}>{dossier.source} ({dossier.file_size_mb} MB)</dd>
            </div>
            <div>
              <dt className="meta-kv-label">Period Ended</dt>
              <dd style={{ margin: 0 }}>{dossier.period_ended}</dd>
            </div>
            <div>
              <dt className="meta-kv-label">CSV Metric Years</dt>
              <dd style={{ margin: 0 }}>
                {dossier.csv_fiscal_years.map((y) => `FY${y}`).join(", ")}
              </dd>
            </div>
            <div>
              <dt className="meta-kv-label">Ingestion Status</dt>
              <dd style={{ margin: 0, color: dossier.vector_index_ready ? "var(--olive)" : "var(--ink)" }}>
                {dossier.chunk_count ?? "—"} chunks ·{" "}
                {dossier.vector_index_ready ? "ChromaDB Indexed" : "Parsed / Demo Ready"}
              </dd>
            </div>
          </dl>

          <div className="receipt-table-wrap" style={{ marginTop: "1rem", marginBottom: 0 }}>
            <table className="editorial-table">
              <caption>Structured Financial Metrics in data/key_financials.csv</caption>
              <thead>
                <tr>
                  <th scope="col">Fiscal Year</th>
                  <th scope="col" className="num">Revenue ($M)</th>
                  <th scope="col" className="num">Operating Income ($M)</th>
                  <th scope="col" className="num">Net Income ($M)</th>
                  <th scope="col" className="num">Diluted EPS ($)</th>
                </tr>
              </thead>
              <tbody>
                {dossier.financial_rows.map((row) => (
                  <tr key={`${row.ticker}-${row.fiscal_year}`}>
                    <th scope="row" className="tabular">FY{row.fiscal_year}</th>
                    <td className="num">${row.revenue_usd_million.toLocaleString("en-US")}</td>
                    <td className="num">${row.operating_income_usd_million.toLocaleString("en-US")}</td>
                    <td className="num">${row.net_income_usd_million.toLocaleString("en-US")}</td>
                    <td className="num">${row.eps_usd.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <DossierChunkBrowser dossier={dossier} backendConnected={backendConnected} />
        </article>
      ))}
    </section>
  );
}
