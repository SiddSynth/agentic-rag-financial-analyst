# The Footnote — Agentic Financial Research

> **"Don't take the AI's word for it."**  
> *An evidence-first financial research workspace where every AI-generated claim links to inspectable SEC Form 10-K passages and deterministic financial worksheets.*  
> An experiment by **SiddSynth**.

---

## Overview

**The Footnote** transforms an agentic RAG prototype into an editorial financial research publication built around one premise: an answer is only as useful as the evidence behind it.

Rather than presenting a conversational chat stream, The Footnote structures every query as an independent **Research Brief** paired with:

- **Follow the Footnote:** Numbered inline citations (`[1]`, `[2]`) that open a contextual evidence inspector (sticky margin panel on desktop, native `<dialog>` drawer on mobile) displaying the verbatim SEC filing passage, stable `chunk_id`, retrieval ranks, and direct SEC EDGAR filing link.
- **The Calculation Receipt:** A transparent Pandas accounting worksheet showing exact CSV input rows, units, mathematical formula, computed result, and Tufte-inspired comparison bars when comparing figures.
- **Behind the Answer:** An expandable execution-path diagram and observable metadata trace (selected route, detected companies, BM25/Vector/RRF rankings, measured duration).
- **The Archive:** Editorial corporate dossiers for Apple (`AAPL`), Microsoft (`MSFT`), and NVIDIA (`NVDA`) with structured financial tables and a searchable chunk browser.
- **Zero-API-Key Curated Demo Mode:** Visitors can test real deterministic CSV math, pre-verified verbatim 10-K excerpts, mixed queries, and insufficient-evidence boundaries immediately—without needing a Gemini API key.

---

## Screenshots

| Research Desk & Follow the Footnote | Publication Masthead & Query Bar |
| :---: | :---: |
| ![Research Desk and Footnote Inspector](docs/screenshots/footnote_and_receipt.png) | ![Masthead and Corporate Dossiers](docs/screenshots/masthead_research_desk.png) |

| Behind the Answer (Execution Trace) | The Archive (Corporate Dossiers) |
| :---: | :---: |
| ![Behind the Answer SVG Pipeline](docs/screenshots/behind_the_answer.png) | ![Corporate Dossiers in The Archive](docs/screenshots/archive_dossiers.png) |

---

## System Architecture

```mermaid
flowchart TD
    Q["User Research Question"] --> Guard["Corpus Scope & Input Guard"]
    Guard -->|Out of scope| OOS["Graceful Insufficient Evidence Brief"]
    Guard -->|In scope| Router{"Query Router<br/>(NUMERIC / NARRATIVE / MIXED)"}

    Router -->|NUMERIC or MIXED| Calc["Validated Pandas Schema<br/>(No eval — 7 explicit ops)"]
    Calc --> CSV[("data/key_financials.csv")]
    CSV --> Receipt["Calculation Receipt & Comparison Bars"]

    Router -->|NARRATIVE or MIXED| Entities["Multi-Company Entity Detector<br/>(AAPL, MSFT, NVDA)"]
    Entities --> PerCo["Independent Per-Company Hybrid Search"]

    subgraph Hybrid RAG Engine
        PerCo --> BM25["BM25Okapi Lexical Search"]
        PerCo --> Chroma[("ChromaDB Vector Search<br/>all-MiniLM-L6-v2")]
        BM25 --> RRF["Reciprocal Rank Fusion<br/>(k=60, keyed by chunk_id)"]
        Chroma --> RRF
    end

    RRF --> Gemini["Gemini 2.5 Flash<br/>(Structured Grounded Output)"]
    Gemini --> CiteVal["Programmatic Citation Validator<br/>(Strips ungrounded chunk refs)"]

    Receipt --> Brief["Structured Research Brief + Margin Footnotes"]
    CiteVal --> Brief
```

---

## Engineering & Security Corrections

1. **Eliminated `eval()` Execution (`backend/calculator.py`):** Replaced LLM-generated Python `eval()` expressions with a Pydantic-validated `CalculationRequest` schema executing only predefined Pandas operations (`lookup`, `compare`, `yoy_growth`, `sum`, `difference`, `ratio`, `ranking`) with missing-year and division-by-zero guards.
2. **Multi-Company Retrieval Isolation (`backend/corpus.py`, `backend/rag_engine.py`):** Replaced the single-branch `if/elif` filter with full-entity extraction (`detect_companies`), independent per-company BM25 + ChromaDB retrieval, and RRF keyed strictly by `chunk_id` so identical boilerplate across filings never collapses or loses source attribution.
3. **Validated Mixed-Query Route:** Supports `MIXED` investigations (e.g., *"How much did NVIDIA's revenue grow between FY2023 and FY2024, and what factors contributed to that growth?"*) combining deterministic Pandas math with verbatim 10-K evidence.
4. **Citation & Untrusted-Data Guardrails:** Wraps filing passages in `<filing_excerpt>` delimiters as untrusted data and programmatically verifies every citation index against the retrieved chunk set before rendering.
5. **API Hardening (`backend/main.py`):** Server-side-only `GOOGLE_API_KEY`, Pydantic length/control-character validation, sliding-window IP rate limiting, and explicit `CORS_ORIGINS` allowlisting.

---

## Project Structure

```text
├── backend/
│   ├── archive_service.py   # Dossier metadata & filing chunk search
│   ├── calculator.py        # Safe Pydantic-validated Pandas calculator
│   ├── corpus.py            # Filing registry, clean HTML/iXBRL parser, entity detection
│   ├── demo_data.py         # Curated verified demo briefs + live CSV math
│   ├── evaluation.py        # Honest simulated vs. live local benchmark reporting
│   ├── main.py              # FastAPI endpoints, CORS, rate limiter
│   ├── rag_engine.py        # HybridRetriever, RRF, mixed router, citation validator
│   └── schemas.py           # API request/response schemas
├── frontend/
│   ├── src/app/             # Next.js App Router layout & editorial CSS design system
│   ├── src/components/      # ResearchWorkspace, EvidenceInspector, CalculationReceiptCard, etc.
│   ├── src/lib/             # Typed API client + standalone static demo fallback
│   └── vercel.json          # Security headers for Vercel deployment
├── data/
│   ├── key_financials.csv   # Structured annual financials (AAPL/MSFT FY22–23, NVDA FY23–24)
│   ├── aapl_fy23.html       # Apple FY2023 Form 10-K
│   ├── msft_fy23.html       # Microsoft FY2023 Form 10-K
│   ├── nvda_fy24.html       # NVIDIA FY2024 Form 10-K
│   ├── corpus_manifest.json # Parsed chunk counts & ingestion metadata
│   └── eval_results.csv     # Legacy simulated benchmark output
├── scripts/
│   ├── download_reports.py  # Downloads SEC EDGAR Form 10-K filings
│   ├── ingest_documents.py  # Cleans iXBRL, assigns chunk IDs, embeds into ChromaDB
│   ├── query_rag.py         # Backward-compatible HybridRAG CLI wrapper
│   ├── agentic_rag.py       # Backward-compatible AgenticRAG CLI wrapper
│   └── evaluate_system.py   # Benchmark runner (simulation or live API)
├── tests/
│   ├── test_calculator.py   # Safe Pandas operations, division-by-zero, schema rejection
│   ├── test_rag_engine.py   # Multi-company RRF, citation validation, mixed route
│   └── test_api.py          # FastAPI integration, demo mode, validation, 503 checks
├── Dockerfile               # Container build pre-indexing ChromaDB for HF Spaces / Render
├── requirements.txt         # Python backend dependencies
└── .env.example             # Environment variable template
```

---

## Local Setup & Reproducible Workflow

### 1. Backend Setup & Corpus Ingestion

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate

pip install -r requirements.txt

# (Optional) Re-download SEC filings if needed:
# python scripts/download_reports.py

# Clean HTML/iXBRL filings and build ChromaDB index (1,238 chunks):
python scripts/ingest_documents.py
```

Run the backend API (works immediately in Demo Mode without an API key; set `GOOGLE_API_KEY` for live Gemini routing & synthesis):

```powershell
# Optional for Live Gemini Mode:
$env:GOOGLE_API_KEY="your_gemini_api_key_here"

python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
# Create frontend/.env.local with NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### 3. Running Backend Tests

```bash
python -m pytest tests/ -v
```

---

## Evaluation Methodology & Honest Limitations

The original repository reported `100% Faithfulness` and `94% Answer Relevancy` across 25 benchmark queries. Inspection of `scripts/evaluate_system.py` showed that `USE_LIVE_API = False` ran in **simulation mode** with cached answers, hardcoded latencies, and regex-based citation checks (`[source.html]`).

To keep reporting honest:

- **Simulated / Cached Baseline (`data/eval_results.csv`):** Clearly labelled in the **Engine & Evaluation** view as non-live simulation output with full methodological caveats.
- **Live Measured Deterministic Pandas Suite:** Executes all 12 numeric benchmark queries through the validated Pandas schema at request time (`12/12 passed`, measuring real wall-clock millisecond timings).
- **Known Corpus & System Limitations:**
  - Structured CSV covers 4 annual metrics across 2 fiscal years per company (`AAPL` & `MSFT`: FY22–FY23; `NVDA`: FY23–FY24).
  - Narrative HTML filings cover one historical Form 10-K per company (`aapl_fy23.html`, `msft_fy23.html`, `nvda_fy24.html`) — no live market prices, 10-Q filings, or investment advice.
  - Open-ended live narrative synthesis requires `GOOGLE_API_KEY` on the FastAPI server; without it, visitors use curated verified 10-K excerpts plus live deterministic CSV calculations.

---

## Deployment Strategy

### Frontend — Vercel (Recommended)

1. Import this repository in Vercel with **Root Directory** set to `frontend`.
2. Leave `NEXT_PUBLIC_API_BASE_URL` unset if deploying purely as a self-contained **Curated Demo** (all numeric CSV calculations and curated 10-K Footnote inspections work out of the box), **or** set `NEXT_PUBLIC_API_BASE_URL` to your hosted FastAPI URL.
3. Build command: `npm run build` (Next.js App Router auto-detected).

### Backend — Hosting Evaluation

- **Why not Vercel Serverless Functions?** `sentence-transformers` (`all-MiniLM-L6-v2`), PyTorch, and `ChromaDB` exceed serverless bundle size limits and cold-boot constraints.
- **Why not Render's 512 MB Free Tier?** Loading PyTorch + `all-MiniLM-L6-v2` + ChromaDB + FastAPI typically consumes ~700 MB–1.2 GB RAM, risking OOM crashes on 512 MB instances.
- **Recommended Free / Low-Cost Option — Hugging Face Spaces (Docker SDK, CPU Basic Free: 2 vCPU / 16 GB RAM):**
  1. Create a new Space with **Docker** SDK.
  2. Push the repository root (the provided `Dockerfile` runs `python scripts/ingest_documents.py` during image build so `chroma_db/` is baked into the container, avoiding runtime re-indexing on ephemeral storage and serving on port `7860`).
  3. Add Space Secrets: `GOOGLE_API_KEY` and `CORS_ORIGINS=https://your-vercel-domain.vercel.app`.
  4. Note: Free CPU Spaces sleep after 48 hours of inactivity (~30–60s cold boot on first wake). For zero-sleep production hosting, deploy the same `Dockerfile` to Render Standard (2 GB RAM) or Fly.io.
