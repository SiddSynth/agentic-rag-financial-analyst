import {
  STATIC_ARCHIVE,
  STATIC_DEMO_CATALOG,
  STATIC_EVALUATION_REPORT,
  runStaticDemoFallback,
} from "./staticDemo";
import type {
  ArchiveOverview,
  DemoCatalogItem,
  EvaluationReport,
  FilingChunkItem,
  HealthStatus,
  ResearchResponse,
  TickerName,
} from "./types";

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!API_BASE) {
    throw new Error("NO_BACKEND_URL");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        if (body?.detail) detail = String(body.detail);
      } catch {
        // ignore parse failure
      }
      const err = new Error(detail) as Error & { status?: number };
      err.status = res.status;
      throw err;
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function getHealth(): Promise<HealthStatus> {
  try {
    const data = await fetchJson<Omit<HealthStatus, "backend_connected">>("/api/health");
    return { ...data, backend_connected: true };
  } catch {
    return {
      status: "standalone",
      product: "The Footnote",
      live_llm_configured: false,
      vector_index_ready: false,
      model: "static-curated-demo",
      backend_connected: false,
    };
  }
}

export async function getArchive(): Promise<{ data: ArchiveOverview; fromBackend: boolean }> {
  try {
    const data = await fetchJson<ArchiveOverview>("/api/archive");
    return { data, fromBackend: true };
  } catch {
    return { data: STATIC_ARCHIVE, fromBackend: false };
  }
}

export async function getFilingChunks(
  source: string,
  query = "",
  offset = 0,
  limit = 8
): Promise<{
  total_matching: number;
  chunks: FilingChunkItem[];
  fromBackend: boolean;
}> {
  try {
    const params = new URLSearchParams({
      q: query,
      offset: String(offset),
      limit: String(limit),
    });
    const data = await fetchJson<{ total_matching: number; chunks: FilingChunkItem[] }>(
      `/api/archive/${encodeURIComponent(source)}/chunks?${params.toString()}`
    );
    return { ...data, fromBackend: true };
  } catch {
    return { total_matching: 0, chunks: [], fromBackend: false };
  }
}

export async function getDemoCatalog(): Promise<DemoCatalogItem[]> {
  try {
    const res = await fetchJson<{ examples: DemoCatalogItem[] }>("/api/demo-examples");
    return res.examples;
  } catch {
    return STATIC_DEMO_CATALOG;
  }
}

export async function getEvaluation(): Promise<{ data: EvaluationReport; fromBackend: boolean }> {
  try {
    const data = await fetchJson<EvaluationReport>("/api/evaluation");
    return { data, fromBackend: true };
  } catch {
    return { data: STATIC_EVALUATION_REPORT, fromBackend: false };
  }
}

export async function submitResearch(
  query: string,
  mode: "auto" | "demo" | "live",
  companyFilter?: TickerName[]
): Promise<{ data: ResearchResponse; fromBackend: boolean; apiError?: string }> {
  try {
    const data = await fetchJson<ResearchResponse>("/api/research", {
      method: "POST",
      body: JSON.stringify({
        query,
        mode,
        company_filter: companyFilter && companyFilter.length > 0 ? companyFilter : null,
      }),
    });
    return { data, fromBackend: true };
  } catch (err) {
    const e = err as Error & { status?: number };
    // Surface explicit backend errors (422 validation, 429 rate limit, 503 missing live key, 502 LLM error)
    if (e.status && e.status >= 400) {
      return {
        data: runStaticDemoFallback(query),
        fromBackend: true,
        apiError: e.message,
      };
    }
    // Network / standalone Vercel deployment without backend URL -> Static Curated Demo fallback
    return {
      data: runStaticDemoFallback(query),
      fromBackend: false,
    };
  }
}
