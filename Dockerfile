FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for lxml / sentence-transformers / chromadb
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --extra-index-url https://download.pytorch.org/whl/cpu torch \
    && pip install --no-cache-dir -r requirements.txt

COPY data ./data
COPY backend ./backend
COPY scripts ./scripts

# Build ChromaDB vector index into image so cold starts do not wait for embedding
RUN python scripts/ingest_documents.py

EXPOSE 7860

CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT:-7860}"]
