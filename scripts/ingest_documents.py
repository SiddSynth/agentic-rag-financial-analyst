"""Ingest SEC 10-K HTML filings into ChromaDB with stable chunk IDs and clean metadata."""

from __future__ import annotations

import json
import shutil
import sys
import time
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_community.vectorstores import Chroma

from backend.corpus import DATA_DIR, DB_DIR, EMBEDDING_MODEL, FILING_REGISTRY, chunk_filing


def ingest() -> dict:
    start_time = time.time()

    print(f"Loading embedding model '{EMBEDDING_MODEL}'...")
    embeddings = HuggingFaceEmbeddings(
        model_name=EMBEDDING_MODEL,
        model_kwargs={"device": "cpu"},
    )

    all_chunks = []
    manifest_filings = {}

    print(f"Parsing {len(FILING_REGISTRY)} SEC 10-K filings from '{DATA_DIR}'...")
    for source_name, spec in FILING_REGISTRY.items():
        file_path = DATA_DIR / source_name
        if not file_path.exists():
            print(f"Skipping missing filing: {file_path}")
            continue
        chunks = chunk_filing(source_name, data_dir=DATA_DIR)
        all_chunks.extend(chunks)
        manifest_filings[source_name] = {
            "source": source_name,
            "company": spec.company,
            "ticker": spec.ticker,
            "fiscal_year": spec.fiscal_year,
            "filing_type": spec.filing_type,
            "period_ended": spec.period_ended,
            "sec_url": spec.sec_url,
            "chunk_count": len(chunks),
            "file_size_bytes": file_path.stat().st_size,
        }
        print(f"  {source_name}: {len(chunks)} clean chunks (sample ID: {chunks[0].metadata['chunk_id']})")

    if not all_chunks:
        raise RuntimeError("No filing HTML files found to ingest.")

    # Replace existing Chroma DB cleanly to prevent stale/duplicate chunks
    if DB_DIR.exists():
        shutil.rmtree(DB_DIR)

    print(f"\nEmbedding {len(all_chunks)} chunks into '{DB_DIR}'...")
    db_start = time.time()
    ids = [chunk.metadata["chunk_id"] for chunk in all_chunks]
    Chroma.from_documents(
        documents=all_chunks,
        embedding=embeddings,
        ids=ids,
        persist_directory=str(DB_DIR),
    )
    db_end = time.time()

    total_time = time.time() - start_time
    manifest = {
        "embedding_model": EMBEDDING_MODEL,
        "chunk_size": 1000,
        "chunk_overlap": 200,
        "total_chunks": len(all_chunks),
        "embedding_seconds": round(db_end - db_start, 2),
        "total_seconds": round(total_time, 2),
        "filings": manifest_filings,
    }
    manifest_path = DATA_DIR / "corpus_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    print("\n--- Ingestion Summary ---")
    print(f"Total Chunks: {len(all_chunks)}")
    print(f"Vector Database Persisted at: {DB_DIR}")
    print(f"Manifest saved at: {manifest_path}")
    print(f"Embedding Time: {db_end - db_start:.2f}s | Total Time: {total_time:.2f}s")
    return manifest


if __name__ == "__main__":
    ingest()
