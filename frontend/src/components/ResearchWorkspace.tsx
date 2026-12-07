"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  getArchive,
  getDemoCatalog,
  getEvaluation,
  getHealth,
  submitResearch,
} from "@/lib/api";
import {
  STATIC_ARCHIVE,
  STATIC_DEMO_CATALOG,
  STATIC_EVALUATION_REPORT,
  runStaticDemoFallback,
} from "@/lib/staticDemo";
import type {
  ArchiveOverview,
  DemoCatalogItem,
  EvaluationReport,
  EvidenceChunk,
  HealthStatus,
  ResearchResponse,
  TickerName,
} from "@/lib/types";
import { ArchiveView } from "./ArchiveView";
import { BehindTheAnswer } from "./BehindTheAnswer";
import { CalculationReceiptCard } from "./CalculationReceiptCard";
import { EngineEvaluationView } from "./EngineEvaluationView";
import { EvidenceInspector } from "./EvidenceInspector";

type ActiveTab = "desk" | "archive" | "engine";

const INITIAL_QUERY =
  "How much did NVIDIA's revenue grow between FY2023 and FY2024, and what factors contributed to that growth?";

export function ResearchWorkspace() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("desk");
  const [modePref, setModePref] = useState<"auto" | "demo" | "live">("auto");
  const [health, setHealth] = useState<HealthStatus>({
    status: "loading",
    product: "The Footnote",
    live_llm_configured: false,
    vector_index_ready: false,
    model: "curated-demo",
    backend_connected: false,
  });

  const [archive, setArchive] = useState<ArchiveOverview>(STATIC_ARCHIVE);
  const [demoCatalog, setDemoCatalog] = useState<DemoCatalogItem[]>(STATIC_DEMO_CATALOG);
  const [evaluation, setEvaluation] = useState<EvaluationReport>(STATIC_EVALUATION_REPORT);

  const [queryInput, setQueryInput] = useState<string>(INITIAL_QUERY);
  const [companyScope, setCompanyScope] = useState<TickerName[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>("");

  const [history, setHistory] = useState<ResearchResponse[]>(() => [
    runStaticDemoFallback(INITIAL_QUERY),
  ]);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [selectedCitationNum, setSelectedCitationNum] = useState<number | null>(1);

  const mobileDialogRef = useRef<HTMLDialogElement | null>(null);
  const queryFieldId = useId();
  const modeSelectId = useId();

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [h, arch, demos, evalData] = await Promise.all([
        getHealth(),
        getArchive(),
        getDemoCatalog(),
        getEvaluation(),
      ]);
      if (!mounted) return;
      setHealth(h);
      setArchive(arch.data);
      setDemoCatalog(demos);
      setEvaluation(evalData.data);
    }
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const currentBrief = history[activeIndex] ?? history[0];
  const activeEvidence: EvidenceChunk | null =
    currentBrief?.evidence.find((e) => e.citation_number === selectedCitationNum) ??
    currentBrief?.evidence[0] ??
    null;

  const openMobileDrawer = () => {
    const dlg = mobileDialogRef.current;
    if (dlg && !dlg.open) {
      dlg.showModal();
    }
  };

  const closeMobileDrawer = () => {
    const dlg = mobileDialogRef.current;
    if (dlg && dlg.open) {
      dlg.close();
    }
  };

  // Light-dismiss polyfill behavior for browsers lacking closedby="any"
  const handleDialogPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dlg = mobileDialogRef.current;
    if (!dlg) return;
    const rect = dlg.getBoundingClientRect();
    const outside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (outside) {
      dlg.close();
    }
  };

  const runInvestigation = async (
    promptText: string,
    explicitCompanies?: TickerName[]
  ) => {
    const trimmed = promptText.trim();
    if (trimmed.length < 3) {
      setApiError("Please enter a research question of at least 3 characters.");
      return;
    }

    setLoading(true);
    setApiError(null);
    setActiveTab("desk");

    const filterToUse = explicitCompanies ?? companyScope;
    const effectiveMode =
      modePref === "auto"
        ? health.backend_connected && health.live_llm_configured
          ? "live"
          : "demo"
        : modePref;

    const result = await submitResearch(trimmed, effectiveMode, filterToUse);
    setLoading(false);

    if (result.apiError) {
      setApiError(result.apiError);
      setStatusMessage(`Request returned an error: ${result.apiError}`);
      return;
    }

    setHistory((prev) => {
      const next = [result.data, ...prev.slice(0, 9)];
      return next;
    });
    setActiveIndex(0);
    setSelectedCitationNum(result.data.evidence[0]?.citation_number ?? null);
    setStatusMessage(
      `Research brief completed via ${result.data.route} route with ${result.data.evidence.length} filing citations.`
    );
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void runInvestigation(queryInput);
  };

  const handleSelectFootnote = (citationNum: number, openDrawerOnMobile = false) => {
    setSelectedCitationNum(citationNum);
    if (
      openDrawerOnMobile &&
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1040px)").matches
    ) {
      openMobileDrawer();
    }
  };

  const toggleCompanyScope = (ticker: TickerName) => {
    setCompanyScope((prev) =>
      prev.includes(ticker) ? prev.filter((t) => t !== ticker) : [...prev, ticker]
    );
  };

  const isLiveMode =
    modePref === "live" ||
    (modePref === "auto" && health.backend_connected && health.live_llm_configured);

  return (
    <div className="page-shell">
      {/* Live status announcer for assistive technologies */}
      <div className="visually-hidden" role="status" aria-live="polite">
        {statusMessage}
      </div>

      {/* Publication Masthead */}
      <header className="masthead">
        <div className="masthead-edition-bar">
          <span>
            Historical SEC 10-K Corpus · AAPL FY23 · MSFT FY23 · NVDA FY24 · Not Live Market Data
          </span>
          <span className={`edition-pill ${isLiveMode ? "is-live" : "is-demo"}`}>
            <span className="status-dot" aria-hidden="true" />
            {isLiveMode
              ? "Live Hybrid Engine"
              : health.backend_connected
              ? "Backend Demo Mode (No API Key)"
              : "Curated Demo Mode"}
          </span>
        </div>

        <div className="masthead-hero">
          <div className="wordmark-group">
            <span className="wordmark-kicker">
              Agentic Financial Research · An Experiment by SiddSynth
            </span>
            <h1 className="wordmark-title">
              THE FOOTNOTE
              <span className="wordmark-sup" aria-hidden="true">
                [1]
              </span>
            </h1>
          </div>

          <div className="masthead-aside">
            <p className="masthead-motto">&ldquo;Good questions deserve better evidence.&rdquo;</p>
            <p className="masthead-tagline">Don&rsquo;t take the AI&rsquo;s word for it.</p>
          </div>
        </div>

        <div className="masthead-nav-row">
          <nav aria-label="Primary sections" className="primary-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "desk"}
              className="tab-btn"
              onClick={() => setActiveTab("desk")}
            >
              Research Desk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "archive"}
              className="tab-btn"
              onClick={() => setActiveTab("archive")}
            >
              The Archive (3 Filings)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "engine"}
              className="tab-btn"
              onClick={() => setActiveTab("engine")}
            >
              Engine &amp; Evaluation
            </button>
          </nav>

          <div className="mode-toggle-group">
            <label htmlFor={modeSelectId}>Execution Mode:</label>
            <select
              id={modeSelectId}
              className="mode-select"
              value={modePref}
              onChange={(e) => setModePref(e.target.value as "auto" | "demo" | "live")}
            >
              <option value="auto">
                Auto ({health.live_llm_configured ? "Live Available" : "Demo Fallback"})
              </option>
              <option value="demo">Curated Demo + CSV Math</option>
              <option value="live">Live Gemini + Hybrid RAG</option>
            </select>
          </div>
        </div>
      </header>

      <main id="main-desk" tabIndex={-1}>
        {activeTab === "desk" && (
          <>
            {/* Opening Dossiers + Immediate Query Desk */}
            <section className="opening-band" aria-label="Corpus scope and research query">
              <div className="dossier-strip" aria-label="Available historical filings">
                {archive.dossiers.map((d) => {
                  const latestRow = [...d.financial_rows].sort(
                    (a, b) => b.fiscal_year - a.fiscal_year
                  )[0];
                  const isScoped = companyScope.includes(d.ticker);
                  return (
                    <div key={d.source} className="dossier-cell">
                      <div className="dossier-cell-head">
                        <h2 className="dossier-company">{d.company}</h2>
                        <span className="dossier-ticker">
                          {d.ticker} · FY{d.filing_fiscal_year} 10-K
                        </span>
                      </div>
                      <p className="dossier-filing-line">
                        CSV coverage: {d.csv_fiscal_years.map((y) => `FY${y}`).join(" & ")} ·{" "}
                        {d.chunk_count ?? "—"} chunks
                      </p>
                      {latestRow && (
                        <div className="dossier-metrics-inline">
                          <span>
                            Rev: ${latestRow.revenue_usd_million.toLocaleString("en-US")}M
                          </span>
                          <span>EPS: ${latestRow.eps_usd.toFixed(2)}</span>
                        </div>
                      )}
                      <button
                        type="button"
                        className="dossier-action-link"
                        aria-pressed={isScoped}
                        onClick={() => toggleCompanyScope(d.ticker)}
                      >
                        {isScoped ? `✓ Focused on ${d.ticker}` : `Scope to ${d.ticker}`}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="query-desk-box">
                <search>
                  <form onSubmit={handleSubmitForm}>
                    <div className="query-label-row">
                      <label htmlFor={queryFieldId} className="query-label">
                        File a Financial Research Question
                      </label>
                      <span className="corpus-scope-note">
                        {companyScope.length > 0
                          ? `Entity filter active: ${companyScope.join(", ")}`
                          : "Independent query investigation · Historical 10-K filings only"}
                      </span>
                    </div>

                    <div className="query-input-row">
                      <input
                        id={queryFieldId}
                        name="query"
                        type="search"
                        className="query-input"
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && e.nativeEvent.isComposing) {
                            e.preventDefault();
                          }
                        }}
                        placeholder="Ask about revenue growth, EPS comparisons, segment structure, or 10-K risks..."
                        minLength={3}
                        maxLength={500}
                        required
                      />
                      <button type="submit" className="query-submit-btn" disabled={loading}>
                        {loading ? "Investigating..." : "Investigate"}
                      </button>
                    </div>
                  </form>
                </search>

                <div className="suggested-prompts-row" aria-label="Supported research questions">
                  <span className="suggested-prefix">Try verified queries:</span>
                  {demoCatalog.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="prompt-chip"
                      onClick={() => {
                        setQueryInput(item.query);
                        void runInvestigation(item.query);
                      }}
                    >
                      {item.query}
                      <span className="prompt-chip-tag">[{item.category}]</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="prompt-chip"
                    onClick={() => {
                      const q = "What is Tesla's stock price today?";
                      setQueryInput(q);
                      void runInvestigation(q);
                    }}
                  >
                    What is Tesla&rsquo;s stock price today?
                    <span className="prompt-chip-tag">[Boundary Test]</span>
                  </button>
                </div>

                {apiError && (
                  <div
                    role="alert"
                    style={{
                      marginTop: "0.85rem",
                      padding: "0.7rem 0.9rem",
                      borderLeft: "3px solid var(--oxblood)",
                      background: "var(--oxblood-wash)",
                      color: "var(--oxblood)",
                      fontSize: "0.9rem",
                    }}
                  >
                    <strong>Backend Notice:</strong> {apiError}
                  </div>
                )}
              </div>
            </section>

            {/* Primary Workspace: Research Brief + Follow the Footnote */}
            <div className="desk-spread">
              <div className="desk-main">
                {/* Session Research History */}
                {history.length > 0 && (
                  <div className="history-strip" aria-label="Session research history">
                    <span className="history-label">Session Briefs ({history.length}):</span>
                    {history.map((item, idx) => (
                      <button
                        key={`${item.query}-${idx}`}
                        type="button"
                        className={`history-pill ${idx === activeIndex ? "is-active" : ""}`}
                        onClick={() => {
                          setActiveIndex(idx);
                          setSelectedCitationNum(item.evidence[0]?.citation_number ?? null);
                        }}
                        title={item.query}
                      >
                        {item.query}
                      </button>
                    ))}
                  </div>
                )}

                {currentBrief && (
                  <article aria-label="Structured research brief">
                    <header className="brief-header">
                      <div className="brief-meta-row">
                        <span
                          className={`route-stamp ${
                            currentBrief.route === "MIXED"
                              ? "is-mixed"
                              : currentBrief.route === "INSUFFICIENT_EVIDENCE"
                              ? "is-insufficient"
                              : ""
                          }`}
                        >
                          {currentBrief.route.replace("_", " ")}
                        </span>
                        <span
                          className={`mode-stamp ${
                            currentBrief.mode === "live" ? "is-live" : ""
                          }`}
                        >
                          {currentBrief.demo_label ||
                            (currentBrief.mode === "live" ? "Live Engine" : "Demo Mode")}
                        </span>
                        {currentBrief.evidence.length > 0 && (
                          <button
                            type="button"
                            className="mobile-evidence-trigger"
                            onClick={openMobileDrawer}
                          >
                            Inspect Footnotes ({currentBrief.evidence.length})
                          </button>
                        )}
                      </div>

                      <h2 className="brief-question">{currentBrief.query}</h2>
                    </header>

                    {/* I. Answer & Inspectable Claims */}
                    <section className="brief-section" aria-labelledby="sec-answer">
                      <h3 id="sec-answer" className="brief-section-heading">
                        I. Concise Findings
                      </h3>
                      <p className="brief-summary">{currentBrief.answer_summary}</p>

                      {currentBrief.insufficient_evidence && (
                        <p
                          style={{
                            margin: "0.75rem 0 0",
                            fontFamily: "var(--font-editorial), Georgia, serif",
                            fontStyle: "italic",
                            color: "var(--oxblood)",
                            fontSize: "0.98rem",
                          }}
                        >
                          &ldquo;The filing doesn&rsquo;t say. Neither will we.&rdquo;
                        </p>
                      )}

                      {currentBrief.claims.length > 0 && (
                        <ul className="claims-list" aria-label="Claim-by-claim citation ledger">
                          {currentBrief.claims.map((claim, idx) => {
                            const isSelected = claim.citation_numbers.includes(
                              selectedCitationNum ?? -1
                            );
                            return (
                              <li
                                key={idx}
                                className={`claim-item ${isSelected ? "is-selected" : ""}`}
                              >
                                <span>{claim.statement}</span>
                                {claim.citation_numbers.map((num) => (
                                  <button
                                    key={num}
                                    type="button"
                                    className={`footnote-btn ${
                                      selectedCitationNum === num ? "is-active" : ""
                                    }`}
                                    aria-label={`Inspect footnote ${num}`}
                                    aria-pressed={selectedCitationNum === num}
                                    onClick={() => handleSelectFootnote(num, true)}
                                  >
                                    [{num}]
                                  </button>
                                ))}
                                {!claim.verified_in_retrieval_set && (
                                  <span className="unverified-flag">
                                    [Unverified against retrieval set]
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </section>

                    {/* II. Calculation Receipt (if numeric/mixed) */}
                    {currentBrief.calculation_receipt && (
                      <section className="brief-section" aria-labelledby="sec-calc">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "baseline",
                            flexWrap: "wrap",
                            gap: "0.5rem",
                            marginBottom: "0.75rem",
                          }}
                        >
                          <h3
                            id="sec-calc"
                            className="brief-section-heading"
                            style={{ margin: 0 }}
                          >
                            II. The Calculation Receipt
                          </h3>
                          <span
                            style={{
                              fontFamily: "var(--font-editorial), Georgia, serif",
                              fontStyle: "italic",
                              fontSize: "0.86rem",
                              color: "var(--ink-muted)",
                            }}
                          >
                            Here is the arithmetic. No magic involved.
                          </span>
                        </div>
                        <CalculationReceiptCard receipt={currentBrief.calculation_receipt} />
                      </section>
                    )}

                    {/* III. Supporting Evidence Index */}
                    {currentBrief.evidence.length > 0 && (
                      <section className="brief-section" aria-labelledby="sec-evidence">
                        <h3 id="sec-evidence" className="brief-section-heading">
                          {currentBrief.calculation_receipt ? "III." : "II."} Source Citations &amp;
                          Supporting Evidence
                        </h3>
                        <div className="evidence-index-list">
                          {currentBrief.evidence.map((ev) => {
                            const isActive = activeEvidence?.chunk_id === ev.chunk_id;
                            return (
                              <button
                                key={ev.chunk_id}
                                type="button"
                                className={`evidence-index-item ${isActive ? "is-active" : ""}`}
                                onClick={() =>
                                  handleSelectFootnote(ev.citation_number ?? 1, true)
                                }
                              >
                                <div className="evidence-item-top">
                                  <span className="evidence-item-cite">
                                    [{ev.citation_number}] {ev.company} FY{ev.fiscal_year} ·{" "}
                                    {ev.chunk_id}
                                  </span>
                                  <span
                                    className={`evidence-support-tag ${
                                      ev.support_status === "mapped_to_claim" ? "is-mapped" : ""
                                    }`}
                                  >
                                    {ev.support_status === "mapped_to_claim"
                                      ? "Verified Claim Support"
                                      : "Retrieved Context Only"}
                                  </span>
                                </div>
                                <p className="evidence-item-snippet">{ev.text}</p>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}

                    {/* IV. Limitations & Disclosed Scope */}
                    {currentBrief.limitations.length > 0 && (
                      <section className="brief-section" aria-labelledby="sec-limits">
                        <h3 id="sec-limits" className="brief-section-heading">
                          Limitations &amp; Missing Information
                        </h3>
                        <div className="limitations-box">
                          <span className="tabular" style={{ fontSize: "0.75rem" }}>
                            SOURCES FIRST. CONCLUSIONS SECOND.
                          </span>
                          <ul>
                            {currentBrief.limitations.map((lim, idx) => (
                              <li key={idx}>{lim}</li>
                            ))}
                          </ul>
                        </div>
                      </section>
                    )}

                    {/* V. Behind the Answer */}
                    <section
                      className="brief-section"
                      style={{ borderBottom: "none" }}
                      aria-labelledby="sec-trace"
                    >
                      <h3 id="sec-trace" className="brief-section-heading">
                        Behind the Answer
                      </h3>
                      <BehindTheAnswer trace={currentBrief.execution_trace} />
                    </section>
                  </article>
                )}
              </div>

              {/* Sticky Desktop Margin Inspector */}
              <aside
                className="evidence-margin-panel"
                aria-label="Follow the Footnote evidence panel"
              >
                <EvidenceInspector
                  evidence={activeEvidence}
                  totalEvidenceCount={currentBrief?.evidence.length ?? 0}
                  allEvidence={currentBrief?.evidence ?? []}
                  onSelectIndex={(num) => handleSelectFootnote(num, false)}
                />
              </aside>
            </div>
          </>
        )}

        {activeTab === "archive" && (
          <ArchiveView
            archive={archive}
            backendConnected={health.backend_connected}
            onInvestigateCompany={(ticker, suggestedPrompt) => {
              setCompanyScope([ticker]);
              setQueryInput(suggestedPrompt);
              void runInvestigation(suggestedPrompt, [ticker]);
            }}
          />
        )}

        {activeTab === "engine" && (
          <EngineEvaluationView
            report={evaluation}
            backendConnected={health.backend_connected}
          />
        )}
      </main>

      {/* Accessible Mobile Evidence Drawer */}
      <dialog
        ref={mobileDialogRef}
        className="evidence-dialog"
        aria-label="Footnote evidence inspector"
        onPointerDown={handleDialogPointerDown}
      >
        <EvidenceInspector
          evidence={activeEvidence}
          totalEvidenceCount={currentBrief?.evidence.length ?? 0}
          allEvidence={currentBrief?.evidence ?? []}
          onSelectIndex={(num) => handleSelectFootnote(num, false)}
          onCloseMobile={closeMobileDrawer}
        />
      </dialog>

      <footer className="site-footer">
        <span>The Footnote · Every number has a history.</span>
        <span>An experiment by SiddSynth · Historical SEC 10-K Corpus (AAPL, MSFT, NVDA)</span>
      </footer>
    </div>
  );
}
