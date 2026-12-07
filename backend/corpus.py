"""Corpus registry, HTML filing parser, and multi-company entity detection."""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional

from bs4 import BeautifulSoup, XMLParsedAsHTMLWarning
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
import warnings

warnings.filterwarnings("ignore", category=XMLParsedAsHTMLWarning)

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT_DIR / "data"
DB_DIR = ROOT_DIR / "chroma_db"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"


@dataclass(frozen=True)
class FilingSpec:
    source: str
    company: str
    ticker: str
    fiscal_year: int
    filing_type: str
    period_ended: str
    cik: str
    sec_url: str
    aliases: tuple[str, ...]


FILING_REGISTRY: Dict[str, FilingSpec] = {
    "aapl_fy23.html": FilingSpec(
        source="aapl_fy23.html",
        company="Apple",
        ticker="AAPL",
        fiscal_year=2023,
        filing_type="Form 10-K",
        period_ended="2023-09-30",
        cik="0000320193",
        sec_url="https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm",
        aliases=("apple", "aapl"),
    ),
    "msft_fy23.html": FilingSpec(
        source="msft_fy23.html",
        company="Microsoft",
        ticker="MSFT",
        fiscal_year=2023,
        filing_type="Form 10-K",
        period_ended="2023-06-30",
        cik="0000789019",
        sec_url="https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
        aliases=("microsoft", "msft"),
    ),
    "nvda_fy24.html": FilingSpec(
        source="nvda_fy24.html",
        company="NVIDIA",
        ticker="NVDA",
        fiscal_year=2024,
        filing_type="Form 10-K",
        period_ended="2024-01-28",
        cik="0001045810",
        sec_url="https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
        aliases=("nvidia", "nvda"),
    ),
}

TICKER_TO_SOURCE: Dict[str, str] = {
    spec.ticker: source for source, spec in FILING_REGISTRY.items()
}

COMPANY_TO_TICKER: Dict[str, str] = {
    "apple": "AAPL",
    "aapl": "AAPL",
    "microsoft": "MSFT",
    "msft": "MSFT",
    "nvidia": "NVDA",
    "nvda": "NVDA",
}


def detect_companies(query: str) -> List[FilingSpec]:
    """Detect all supported companies mentioned in a query in deterministic order."""
    if not query:
        return []
    q = query.lower()
    matched: List[FilingSpec] = []
    for spec in FILING_REGISTRY.values():
        pattern = r"\b(?:" + "|".join(re.escape(alias) for alias in spec.aliases) + r")\b"
        if re.search(pattern, q):
            matched.append(spec)
    return matched


def detect_tickers(query: str) -> List[str]:
    """Return list of matched ticker symbols in deterministic order."""
    return [spec.ticker for spec in detect_companies(query)]


def detect_years(query: str) -> List[int]:
    """Extract 4-digit fiscal years (2020-2029) mentioned in a query."""
    if not query:
        return []
    matches = re.findall(r"\b(?:FY\s*)?(202[0-9])\b", query, flags=re.IGNORECASE)
    # Also support FY22 / FY23 / FY24 shorthand
    short_matches = re.findall(r"\bFY\s*'?([2][0-9])\b", query, flags=re.IGNORECASE)
    years: List[int] = []
    for y in matches:
        yr = int(y)
        if yr not in years:
            years.append(yr)
    for sy in short_matches:
        yr = 2000 + int(sy)
        if yr not in years:
            years.append(yr)
    return years


def extract_clean_filing_text(file_path: Path) -> str:
    """Parse an SEC iXBRL/HTML filing and strip hidden taxonomy/script tags."""
    raw_html = file_path.read_text(encoding="utf-8", errors="ignore")
    soup = BeautifulSoup(raw_html, "lxml")

    for tag in soup(["script", "style", "noscript", "ix:header", "ix:hidden"]):
        tag.decompose()

    for tag in soup.find_all(style=re.compile(r"display\s*:\s*none", re.IGNORECASE)):
        tag.decompose()

    raw_text = soup.get_text(separator="\n")
    # Normalize non-breaking spaces and excessive whitespace while preserving paragraphs
    lines = [re.sub(r"[ \t\xa0]+", " ", line).strip() for line in raw_text.splitlines()]
    non_empty = [line for line in lines if line]
    return "\n".join(non_empty)


def chunk_filing(source_name: str, data_dir: Optional[Path] = None) -> List[Document]:
    """Load, clean, and split a filing into Documents with stable chunk IDs and metadata."""
    spec = FILING_REGISTRY[source_name]
    target_dir = data_dir or DATA_DIR
    file_path = target_dir / source_name
    if not file_path.exists():
        raise FileNotFoundError(f"Filing not found: {file_path}")

    clean_text = extract_clean_filing_text(file_path)
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        length_function=len,
    )
    stem = Path(source_name).stem
    base_doc = Document(
        page_content=clean_text,
        metadata={
            "source": spec.source,
            "company": spec.company,
            "ticker": spec.ticker,
            "fiscal_year": spec.fiscal_year,
            "filing_type": spec.filing_type,
            "sec_url": spec.sec_url,
        },
    )
    chunks = splitter.split_documents([base_doc])
    for idx, chunk in enumerate(chunks):
        chunk_id = f"{stem}::chunk_{idx:04d}"
        chunk.metadata["chunk_id"] = chunk_id
        chunk.metadata["chunk_index"] = idx
    return chunks
