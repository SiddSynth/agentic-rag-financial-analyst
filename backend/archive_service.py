"""Archive dossier service and safe filing chunk browser."""

from __future__ import annotations

import json
from functools import lru_cache
from typing import Any, Dict, List, Optional

from backend.calculator import METRIC_METADATA, load_financials_df
from backend.corpus import DATA_DIR, DB_DIR, FILING_REGISTRY, chunk_filing


def _load_manifest() -> Optional[Dict[str, Any]]:
    manifest_path = DATA_DIR / "corpus_manifest.json"
    if manifest_path.exists():
        return json.loads(manifest_path.read_text(encoding="utf-8"))
    return None


@lru_cache(maxsize=4)
def _get_filing_chunks_cached(source_name: str) -> List[Dict[str, Any]]:
    chunks = chunk_filing(source_name, data_dir=DATA_DIR)
    return [
        {
            "chunk_id": c.metadata["chunk_id"],
            "chunk_index": c.metadata["chunk_index"],
            "source": c.metadata["source"],
            "company": c.metadata["company"],
            "ticker": c.metadata["ticker"],
            "fiscal_year": c.metadata["fiscal_year"],
            "filing_type": c.metadata["filing_type"],
            "sec_url": c.metadata["sec_url"],
            "text": c.page_content,
        }
        for c in chunks
    ]


def get_archive_dossiers() -> Dict[str, Any]:
    df = load_financials_df()
    manifest = _load_manifest()
    chroma_ready = DB_DIR.exists() and any(DB_DIR.iterdir()) if DB_DIR.exists() else False

    dossiers: List[Dict[str, Any]] = []
    for source_name, spec in FILING_REGISTRY.items():
        file_path = DATA_DIR / source_name
        file_exists = file_path.exists()
        file_size_mb = round(file_path.stat().st_size / (1024 * 1024), 2) if file_exists else 0.0

        comp_df = df[df["ticker"] == spec.ticker].sort_values("fiscal_year")
        csv_years = [int(y) for y in comp_df["fiscal_year"].tolist()]
        financial_rows = comp_df.to_dict(orient="records")

        manifest_entry = (manifest or {}).get("filings", {}).get(source_name, {})
        chunk_count = manifest_entry.get("chunk_count")
        if chunk_count is None and file_exists:
            chunk_count = len(_get_filing_chunks_cached(source_name))

        dossiers.append(
            {
                "source": spec.source,
                "company": spec.company,
                "ticker": spec.ticker,
                "cik": spec.cik,
                "filing_type": spec.filing_type,
                "filing_fiscal_year": spec.fiscal_year,
                "period_ended": spec.period_ended,
                "csv_fiscal_years": csv_years,
                "available_metrics": [
                    {"key": k, "label": v["label"], "unit": v["unit"]}
                    for k, v in METRIC_METADATA.items()
                ],
                "financial_rows": financial_rows,
                "html_present": file_exists,
                "file_size_mb": file_size_mb,
                "chunk_count": chunk_count,
                "vector_index_ready": chroma_ready,
                "sec_url": spec.sec_url,
            }
        )

    return {
        "corpus_scope": "Historical SEC Form 10-K filings (Apple FY23, Microsoft FY23, NVIDIA FY24) & annual CSV metrics (FY22–FY24).",
        "is_live_market_data": False,
        "vector_index_ready": chroma_ready,
        "embedding_model": (manifest or {}).get("embedding_model", "all-MiniLM-L6-v2"),
        "total_chunks": (manifest or {}).get("total_chunks") or sum(d["chunk_count"] or 0 for d in dossiers),
        "dossiers": dossiers,
    }


def search_filing_chunks(
    source_name: str,
    query: str = "",
    offset: int = 0,
    limit: int = 12,
) -> Dict[str, Any]:
    if source_name not in FILING_REGISTRY:
        raise KeyError(f"Unknown filing source: {source_name}")
    chunks = _get_filing_chunks_cached(source_name)
    if query.strip():
        q = query.strip().lower()
        filtered = [c for c in chunks if q in c["text"].lower()]
    else:
        filtered = chunks

    total = len(filtered)
    sliced = filtered[offset : offset + limit]
    return {
        "source": source_name,
        "total_matching": total,
        "offset": offset,
        "limit": limit,
        "chunks": sliced,
    }
