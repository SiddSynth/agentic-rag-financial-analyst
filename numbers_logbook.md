# Financial RAG evaluation notes

## Dataset and indexing

The repo includes three SEC filings for Apple, Microsoft, and NVIDIA and a separate [CSV of extracted financial figures](data/key_financials.csv). The original ingestion notes recorded 1,308 chunks using chunks of 1,000 characters with 200 characters of overlap. Run [ingestion](scripts/ingest_documents.py) to confirm counts for the current files and dependency versions.

## Offline fixture replay

The [evaluation harness](scripts/evaluate_system.py) defaults to offline replay of 25 cases. It copies the expected route to the actual route and reads fixture answers and timings. The checked-in [results CSV](data/eval_results.csv) records those values. Citation presence or a confidence flag can satisfy the narrative grounding check. Treat the stored metrics as fixture diagnostics.

A live evaluation should record model configuration, per-query wall-clock latency, exact numeric answers with units, and whether cited passages support the answer. Retain fixtures and live results as separate artifacts.
