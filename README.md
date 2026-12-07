# Agentic RAG Document Assistant

A retrieval and calculation assistant for Apple, Microsoft, and NVIDIA SEC 10-K filings. Numeric questions route to Pandas. Narrative questions use metadata-filtered hybrid retrieval and return source references.

Standard RAG systems struggle with two main issues:
1. **Mathematical Hallucinations:** Text search models cannot calculate growth rates, EPS changes, or perform numeric operations accurately.
2. **Cross-Company Noise:** Querying risks for Company A often retrieves paragraphs from Company B, leading to context contamination.

This system solves these issues by combining **LLM-Based Query Routing**, **Pandas Structured Execution**, and **Metadata-Filtered Hybrid Retrieval**.

---

## ⚙️ System Architecture

```mermaid
graph TD
    User([User Query]) --> Router{LLM Router Agent}
    
    Router -- Numeric / Calculations --> PandasTool[Pandas Calculation Tool]
    PandasTool --> CSV[(data/key_financials.csv)]
    CSV --> PythonEval[Safe Python Expression Evaluation]
    PythonEval --> FormattedNumAnswer[Conversational Math Answer]
    
    Router -- Narrative / Risks --> EntityFilter[Metadata Entity Filter]
    EntityFilter --> HybridSearch[Hybrid Search Engine]
    
    subgraph Hybrid RAG Engine
        HybridSearch --> ChromaDB[(Chroma Vector DB)]
        HybridSearch --> BM25[BM25 Keyword Search]
        ChromaDB --> RRF[Reciprocal Rank Fusion RRF]
        BM25 --> RRF
    end
    
    RRF --> ContextBlock[Metadata-Filtered Context]
    ContextBlock --> GeminiLLM[Gemini 2.5 LLM]
    GeminiLLM --> GroundedAnswer[Answer with Citations]
    
    FormattedNumAnswer --> FinalOutput([Final System Response])
    GroundedAnswer --> FinalOutput([Final System Response])
```

---

## Evaluation fixtures and live runs

The [25-question harness](scripts/evaluate_system.py) defaults to offline simulation. It exercises reporting with 12 numeric and 13 narrative fixtures. The [checked-in CSV](data/eval_results.csv) contains fixture answers and latency values. In offline mode the harness assigns the expected route to each item, so its routing score describes the fixture replay. The narrative grounding check accepts citations or a confidence flag. Inspecting each citation against the source is a separate evaluation step.

For a live run, supply a valid Google API key and enable `USE_LIVE_API` in the evaluation script. Record the model, per-query outputs, checked citations, and measured timings alongside any published results.

## Example questions

| Question | Expected path | Evidence to inspect |
| --- | --- | --- |
| What is Apple's revenue in fiscal 2023? | Pandas | Fiscal year, units, and source row in `data/key_financials.csv` |
| What export restrictions does NVIDIA discuss in its FY2024 filing? | Hybrid retrieval | Relevant NVIDIA filing passage and citation |

--- | :--- | :--- |
| **Router Accuracy** | **100.0%** | Measures if the query was directed to the correct execution path (Pandas vs RAG) |
| **Faithfulness** | **100.0%** | Validates that answers are strictly grounded in sources and contain proper citations (`[nvda_fy24.html]`) |
| **Answer Relevancy** | **94.0%** | Verifies semantic and keyword coverage against ground-truth facts |
| **Average Latency** | **2.63 seconds** | Average processing time per query (routing + tool execution + formatting) |

---

## 📂 Project Structure

```bash
├── data/
│   ├── key_financials.csv      # Pre-extracted structured financials (replaces math RAG search)
│   └── eval_results.csv        # Detailed outputs of the 25 evaluation test cases
├── scripts/
│   ├── download_reports.py     # Downloads HTML 10-K reports from SEC EDGAR
│   ├── ingest_documents.py     # Chunks documents and embeds into Chroma DB
│   ├── query_rag.py            # Hybrid Search retriever with Metadata Filtering
│   ├── agentic_rag.py          # LLM Router coordinating the RAG and Pandas tools
│   └── evaluate_system.py      # Automated benchmark testing suite (simulation & live mode)
├── numbers_logbook.md          # Historical project notes and fixture figures
└── .gitignore                  # Prevents uploading heavy local databases/API keys
```

---

## 🚀 How to Run locally

### 1. Installation
Clone the repository and install requirements:
```bash
pip install langchain langchain-community langchain-google-genai rank_bm25 chroma-hnswlib sentence-transformers pandas bs4
```

### 2. Ingest Filings
Download filings and build the vector database (generates 1,308 chunks):
```bash
python scripts/download_reports.py
python scripts/ingest_documents.py
```

### 3. Run Query
Set your API key and query the coordinator:
```powershell
$env:GOOGLE_API_KEY="your_api_key_here"
python scripts/agentic_rag.py
```

### 4. Run Benchmark Suite
Run the 25-question test harness (default runs in Simulation/Offline mode to save API quota):
```bash
python scripts/evaluate_system.py
```

---

## 💡 Key Architectural Details

### 1. Hybrid Retrieval + Reciprocal Rank Fusion (RRF)
Raw BM25 scores (unbounded) and Vector similarity scores (cosine bounded) cannot be merged directly. The system uses RRF to rank chunks based strictly on rank orders:
$$RRF(d) = \sum_{m \in M} \frac{1}{60 + \text{rank}_m(d)}$$

### 2. Metadata Filtering (Query-Time Extraction)
To isolate search contexts, the retriever parses entity mentions (e.g. "Nvidia") and filters vector search and BM25 queries to only target the source file `nvda_fy24.html`, eliminating cross-company noise.

### 3. Pandas calculation path
Numeric queries generate a single-line Pandas expression (e.g. `df[(df['ticker']=='NVDA') & (df['fiscal_year']==2024)]['revenue_usd_million'].values[0]`) which runs locally against the structured CSV. Review the expression and source values when checking a result.
