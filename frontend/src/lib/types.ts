export type TickerName = "AAPL" | "MSFT" | "NVDA";

export type RouteType = "NUMERIC" | "NARRATIVE" | "MIXED" | "INSUFFICIENT_EVIDENCE";

export type OperationName =
  | "lookup"
  | "compare"
  | "yoy_growth"
  | "sum"
  | "difference"
  | "ratio"
  | "ranking";

export type MetricName =
  | "revenue_usd_million"
  | "net_income_usd_million"
  | "operating_income_usd_million"
  | "eps_usd";

export interface CalculationInputRow {
  company: string;
  ticker: string;
  fiscal_year: number;
  metric_label: string;
  value: number;
  formatted_value: string;
  unit: string;
}

export interface ChartBarDatum {
  label: string;
  ticker: string;
  fiscal_year: number;
  value: number;
  formatted_value: string;
}

export interface ChartData {
  title: string;
  unit: string;
  series: ChartBarDatum[];
}

export interface CalculationReceipt {
  status: "ok" | "insufficient_data" | "invalid_request";
  operation: OperationName;
  metric: MetricName;
  metric_label: string;
  unit: string;
  title: string;
  source_file: string;
  source_rows: Record<string, string | number>[];
  inputs: CalculationInputRow[];
  formula: string;
  result_value: number | Record<string, string | number>[] | null;
  result_formatted: string;
  summary_text: string;
  missing_data_note?: string | null;
  chart_data?: ChartData | null;
}

export interface EvidenceChunk {
  citation_number: number | null;
  chunk_id: string;
  source: string;
  company: string;
  ticker: string;
  fiscal_year: number;
  filing_type: string;
  sec_url: string;
  text: string;
  highlight_terms: string[];
  rrf_score: number;
  bm25_rank?: number | null;
  vector_rank?: number | null;
  retrieval_status: "retrieved_from_filing";
  support_status: "mapped_to_claim" | "retrieved_context_only";
}

export interface AnswerClaim {
  statement: string;
  citation_numbers: number[];
  citation_chunk_ids: string[];
  verified_in_retrieval_set: boolean;
}

export interface ExecutionStepSummary {
  step: string;
  detail: string;
}

export interface RRFTraceItem {
  chunk_id: string;
  source: string;
  company: string;
  bm25_rank?: number | null;
  vector_rank?: number | null;
  rrf_score: number;
}

export interface ExecutionTrace {
  route: RouteType;
  detected_companies: string[];
  retrieval_methods: string[];
  chunks_searched: number;
  chunks_returned: number;
  rrf_rankings: RRFTraceItem[];
  processing_ms: number;
  model_used: string;
  mode: "live" | "demo";
  steps: ExecutionStepSummary[];
}

export interface ResearchResponse {
  query: string;
  route: RouteType;
  mode: "live" | "demo";
  answer_summary: string;
  claims: AnswerClaim[];
  evidence: EvidenceChunk[];
  calculation_receipt?: CalculationReceipt | null;
  limitations: string[];
  insufficient_evidence: boolean;
  execution_trace: ExecutionTrace;
  demo_label?: string | null;
}

export interface HealthStatus {
  status: string;
  product: string;
  live_llm_configured: boolean;
  vector_index_ready: boolean;
  model: string;
  backend_connected: boolean;
}

export interface FinancialRow {
  company: string;
  ticker: TickerName;
  fiscal_year: number;
  revenue_usd_million: number;
  net_income_usd_million: number;
  operating_income_usd_million: number;
  eps_usd: number;
}

export interface ArchiveDossier {
  source: string;
  company: string;
  ticker: TickerName;
  cik: string;
  filing_type: string;
  filing_fiscal_year: number;
  period_ended: string;
  csv_fiscal_years: number[];
  available_metrics: { key: string; label: string; unit: string }[];
  financial_rows: FinancialRow[];
  html_present: boolean;
  file_size_mb: number;
  chunk_count: number | null;
  vector_index_ready: boolean;
  sec_url: string;
}

export interface ArchiveOverview {
  corpus_scope: string;
  is_live_market_data: boolean;
  vector_index_ready: boolean;
  embedding_model: string;
  total_chunks: number;
  dossiers: ArchiveDossier[];
}

export interface FilingChunkItem {
  chunk_id: string;
  chunk_index: number;
  source: string;
  company: string;
  ticker: string;
  fiscal_year: number;
  filing_type: string;
  sec_url: string;
  text: string;
}

export interface DemoCatalogItem {
  id: string;
  query: string;
  category: string;
  companies: TickerName[];
  demo_verified: boolean;
}

export interface EvaluationReport {
  cached_baseline: {
    mode_label: string;
    total_queries: number;
    router_accuracy_pct: number;
    faithfulness_score: number;
    relevancy_score: number;
    reported_avg_latency_s: number;
    is_live_measured: boolean;
    methodology_notes: string[];
  } | null;
  cached_rows: Record<string, string | number>[];
  live_deterministic_numeric_check: {
    mode_label: string;
    total_queries: number;
    passed: number;
    total_measured_ms: number;
    avg_measured_ms: number;
    checks: {
      query: string;
      route: string;
      operation: string | null;
      status: string;
      result: string;
      passed: boolean;
      measured_ms: number;
    }[];
  };
  known_limitations: string[];
}
