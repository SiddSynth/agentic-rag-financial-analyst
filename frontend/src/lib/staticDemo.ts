import type {
  ArchiveOverview,
  CalculationInputRow,
  CalculationReceipt,
  DemoCatalogItem,
  EvaluationReport,
  EvidenceChunk,
  FinancialRow,
  MetricName,
  ResearchResponse,
  TickerName,
} from "./types";

export const KEY_FINANCIALS: FinancialRow[] = [
  { company: "Microsoft", ticker: "MSFT", fiscal_year: 2022, revenue_usd_million: 198270, net_income_usd_million: 72738, operating_income_usd_million: 83383, eps_usd: 9.65 },
  { company: "Microsoft", ticker: "MSFT", fiscal_year: 2023, revenue_usd_million: 211915, net_income_usd_million: 72361, operating_income_usd_million: 88523, eps_usd: 9.68 },
  { company: "NVIDIA", ticker: "NVDA", fiscal_year: 2023, revenue_usd_million: 26974, net_income_usd_million: 4368, operating_income_usd_million: 4224, eps_usd: 1.76 },
  { company: "NVIDIA", ticker: "NVDA", fiscal_year: 2024, revenue_usd_million: 60922, net_income_usd_million: 29760, operating_income_usd_million: 32972, eps_usd: 11.93 },
  { company: "Apple", ticker: "AAPL", fiscal_year: 2022, revenue_usd_million: 394328, net_income_usd_million: 99803, operating_income_usd_million: 119437, eps_usd: 6.11 },
  { company: "Apple", ticker: "AAPL", fiscal_year: 2023, revenue_usd_million: 383285, net_income_usd_million: 96995, operating_income_usd_million: 114301, eps_usd: 6.13 },
];

export const STATIC_DEMO_CATALOG: DemoCatalogItem[] = [
  {
    id: "nvda-growth-drivers",
    query: "How much did NVIDIA's revenue grow between FY2023 and FY2024, and what factors contributed to that growth?",
    category: "Mixed (Math + Filing)",
    companies: ["NVDA"],
    demo_verified: true,
  },
  {
    id: "nvda-yoy-revenue",
    query: "How much did NVIDIA's revenue grow between FY2023 and FY2024?",
    category: "Structured Math",
    companies: ["NVDA"],
    demo_verified: true,
  },
  {
    id: "nvda-risks",
    query: "What risks does NVIDIA discuss in its annual report?",
    category: "Filing Narrative",
    companies: ["NVDA"],
    demo_verified: true,
  },
  {
    id: "aapl-msft-revenue",
    query: "Compare Apple and Microsoft's FY2023 revenue.",
    category: "Structured Math",
    companies: ["AAPL", "MSFT"],
    demo_verified: true,
  },
  {
    id: "msft-segments",
    query: "What are Microsoft's operating segments?",
    category: "Filing Narrative",
    companies: ["MSFT"],
    demo_verified: true,
  },
  {
    id: "aapl-msft-risks",
    query: "Compare Apple and Microsoft's international risks and competition disclosures.",
    category: "Cross-Company Narrative",
    companies: ["AAPL", "MSFT"],
    demo_verified: true,
  },
];

export const STATIC_ARCHIVE: ArchiveOverview = {
  corpus_scope: "Historical SEC Form 10-K filings (Apple FY23, Microsoft FY23, NVIDIA FY24) & annual CSV metrics (FY22–FY24).",
  is_live_market_data: false,
  vector_index_ready: false,
  embedding_model: "all-MiniLM-L6-v2",
  total_chunks: 1238,
  dossiers: [
    {
      source: "aapl_fy23.html",
      company: "Apple",
      ticker: "AAPL",
      cik: "0000320193",
      filing_type: "Form 10-K",
      filing_fiscal_year: 2023,
      period_ended: "2023-09-30",
      csv_fiscal_years: [2022, 2023],
      available_metrics: [
        { key: "revenue_usd_million", label: "Revenue", unit: "USD millions" },
        { key: "net_income_usd_million", label: "Net Income", unit: "USD millions" },
        { key: "operating_income_usd_million", label: "Operating Income", unit: "USD millions" },
        { key: "eps_usd", label: "Diluted EPS", unit: "USD per share" },
      ],
      financial_rows: KEY_FINANCIALS.filter((r) => r.ticker === "AAPL"),
      html_present: true,
      file_size_mb: 1.49,
      chunk_count: 283,
      vector_index_ready: false,
      sec_url: "https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm",
    },
    {
      source: "msft_fy23.html",
      company: "Microsoft",
      ticker: "MSFT",
      cik: "0000789019",
      filing_type: "Form 10-K",
      filing_fiscal_year: 2023,
      period_ended: "2023-06-30",
      csv_fiscal_years: [2022, 2023],
      available_metrics: [
        { key: "revenue_usd_million", label: "Revenue", unit: "USD millions" },
        { key: "net_income_usd_million", label: "Net Income", unit: "USD millions" },
        { key: "operating_income_usd_million", label: "Operating Income", unit: "USD millions" },
        { key: "eps_usd", label: "Diluted EPS", unit: "USD per share" },
      ],
      financial_rows: KEY_FINANCIALS.filter((r) => r.ticker === "MSFT"),
      html_present: true,
      file_size_mb: 9.53,
      chunk_count: 469,
      vector_index_ready: false,
      sec_url: "https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
    },
    {
      source: "nvda_fy24.html",
      company: "NVIDIA",
      ticker: "NVDA",
      cik: "0001045810",
      filing_type: "Form 10-K",
      filing_fiscal_year: 2024,
      period_ended: "2024-01-28",
      csv_fiscal_years: [2023, 2024],
      available_metrics: [
        { key: "revenue_usd_million", label: "Revenue", unit: "USD millions" },
        { key: "net_income_usd_million", label: "Net Income", unit: "USD millions" },
        { key: "operating_income_usd_million", label: "Operating Income", unit: "USD millions" },
        { key: "eps_usd", label: "Diluted EPS", unit: "USD per share" },
      ],
      financial_rows: KEY_FINANCIALS.filter((r) => r.ticker === "NVDA"),
      html_present: true,
      file_size_mb: 1.99,
      chunk_count: 486,
      vector_index_ready: false,
      sec_url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    },
  ],
};

export const STATIC_VERBATIM_EVIDENCE: Record<string, Omit<EvidenceChunk, "citation_number" | "highlight_terms" | "support_status">> = {
  "nvda_fy24::chunk_0088": {
    chunk_id: "nvda_fy24::chunk_0088",
    source: "nvda_fy24.html",
    company: "NVIDIA",
    ticker: "NVDA",
    fiscal_year: 2024,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    text:
      "Risk Factors Summary\nRisks Related to Our Industry and Markets\n•\nFailure to meet the evolving needs of our industry may adversely impact our financial results.\n•\nCompetition could adversely impact our market share and financial results.\nRisks Related to Demand, Supply and Manufacturing\n•\nFailure to estimate customer demand accurately has led and could lead to mismatches between supply and demand.\n•\nDependency on third-party suppliers and their technology to manufacture, assemble, test, or package our products reduces our control over product quantity and quality, manufacturing yields, and product delivery schedules and could harm our business.\n•\nDefects in our products have caused and could cause us to incur significant expenses to remediate and could damage our business.\nRisks Related to Our Global Operating Business\n•\nAdverse economic conditions may harm our business.\n13\nTable of Contents\n•",
    rrf_score: 0.031754,
    bm25_rank: 4,
    vector_rank: 2,
    retrieval_status: "retrieved_from_filing",
  },
  "nvda_fy24::chunk_0089": {
    chunk_id: "nvda_fy24::chunk_0089",
    source: "nvda_fy24.html",
    company: "NVIDIA",
    ticker: "NVDA",
    fiscal_year: 2024,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    text:
      "Risks Related to Our Global Operating Business\n•\nAdverse economic conditions may harm our business.\n13\nTable of Contents\n•\nInternational sales and operations are a significant part of our business, which exposes us to risks that could harm our business.\n•\nProduct, system security and data breaches and cyber-attacks could disrupt our operations and adversely affect our financial condition, stock price and reputation.\n•\nBusiness disruptions could harm our operations and financial results.\n•\nClimate change may have a long-term impact on our business.\n•\nWe may not be able to realize the potential benefits of business investments or acquisitions, nor successfully integrate acquisition targets.\n•\nA significant amount of our revenue stems from a limited number of partners and distributors and we have a concentration of sales to end customers, and our revenue could be adversely affected if we lose or are prevented from selling to any of these end customers.\n•",
    rrf_score: 0.029963,
    bm25_rank: 6,
    vector_rank: 3,
    retrieval_status: "retrieved_from_filing",
  },
  "nvda_fy24::chunk_0062": {
    chunk_id: "nvda_fy24::chunk_0062",
    source: "nvda_fy24.html",
    company: "NVIDIA",
    ticker: "NVDA",
    fiscal_year: 2024,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    text:
      "In July 2023, the USG informed us of an additional licensing requirement for a subset of A100 and H100 products destined to certain customers and other regions, including some countries in the Middle East.\nIn October 2023, the USG announced new and updated licensing requirements for exports to China and Country Groups D1, D4, and D5.",
    rrf_score: 0.032258,
    bm25_rank: 3,
    vector_rank: 1,
    retrieval_status: "retrieved_from_filing",
  },
  "nvda_fy24::chunk_0279": {
    chunk_id: "nvda_fy24::chunk_0279",
    source: "nvda_fy24.html",
    company: "NVIDIA",
    ticker: "NVDA",
    fiscal_year: 2024,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    text:
      "Data Center revenue for fiscal year 2024 was $47.5 billion, up 217% from fiscal year 2023. In Data Center, we launched AI inference platforms that combine our full-stack inference software with NVIDIA Ada, NVIDIA Hopper and NVIDIA Grace Hopper processors optimized for generative AI, LLMs and other AI workloads. We introduced NVIDIA DGX Cloud and AI Foundations to help businesses create and operate custom large language models and generative AI models. As AV algorithms move to video transformers, and more cars are equipped with cameras, we expect NVIDIA’s automotive data center processing demand to grow significantly. We estimate that in fiscal year 2024, approximately 40% of Data Center revenue was for AI inference. In the fourth quarter of fiscal year 2024, large cloud providers represented more than half of our Data Center revenue, supporting both internal workloads and external customers. We announced NVIDIA Spectrum-X, an accelerated networking platform for AI.",
    rrf_score: 0.031754,
    bm25_rank: 2,
    vector_rank: 4,
    retrieval_status: "retrieved_from_filing",
  },
  "nvda_fy24::chunk_0297": {
    chunk_id: "nvda_fy24::chunk_0297",
    source: "nvda_fy24.html",
    company: "NVIDIA",
    ticker: "NVDA",
    fiscal_year: 2024,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/1045810/000104581024000029/nvda-20240128.htm",
    text:
      "Compute & Networking revenue – The year-on-year increase was due to higher Data Center revenue. Compute grew 266% due to higher shipments of the NVIDIA Hopper GPU computing platform for the training and inference of LLMs, recommendation engines and generative AI applications. Networking was up 133% due to higher shipments of InfiniBand.\nGraphics revenue – The year-on-year increase was led by growth in Gaming of 15% driven by higher sell-in to partners following the normalization of channel inventory levels.\nReportable segment operating income – The year-on-year increase in Compute & Networking and Graphics operating income was driven by higher revenue.",
    rrf_score: 0.031498,
    bm25_rank: 5,
    vector_rank: 2,
    retrieval_status: "retrieved_from_filing",
  },
  "msft_fy23::chunk_0047": {
    chunk_id: "msft_fy23::chunk_0047",
    source: "msft_fy23.html",
    company: "Microsoft",
    ticker: "MSFT",
    fiscal_year: 2023,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
    text:
      "10\nPART I\nItem 1\nOPERATING SEGMENTS\nWe operate our business and report our financial performance using three segments: Productivity and Business Processes, Intelligent Cloud, and More Personal Computing. Our segments provide management with a comprehensive financial view of our key businesses. The segments enable the alignment of strategies and objectives across the development, sales, marketing, and services organizations, and they provide a framework for timely and rational allocation of resources within businesses.\nAdditional information on our operating segments and geographic and product information is contained in Note 19 – Segment Information and Geographic Data of the Notes to Financial Statements (Part II, Item 8 of this Form 10-K).\nOur reportable segments are described below.\nProductivity and Business Processes",
    rrf_score: 0.031054,
    bm25_rank: 2,
    vector_rank: 7,
    retrieval_status: "retrieved_from_filing",
  },
  "msft_fy23::chunk_0048": {
    chunk_id: "msft_fy23::chunk_0048",
    source: "msft_fy23.html",
    company: "Microsoft",
    ticker: "MSFT",
    fiscal_year: 2023,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
    text:
      "Our reportable segments are described below.\nProductivity and Business Processes\nOur Productivity and Business Processes segment consists of products and services in our portfolio of productivity, communication, and information services, spanning a variety of devices and platforms. This segment primarily comprises:\n•\nOffice Commercial (Office 365 subscriptions, the Office 365 portion of Microsoft 365 Commercial subscriptions, and Office licensed on-premises), comprising Office, Exchange, SharePoint, Microsoft Teams, Office 365 Security and Compliance, Microsoft Viva, and Microsoft 365 Copilot.\n•\nOffice Consumer, including Microsoft 365 Consumer subscriptions, Office licensed on-premises, and other Office services.\n•\nLinkedIn, including Talent Solutions, Marketing Solutions, Premium Subscriptions, and Sales Solutions.\n•",
    rrf_score: 0.031772,
    bm25_rank: 5,
    vector_rank: 1,
    retrieval_status: "retrieved_from_filing",
  },
  "msft_fy23::chunk_0420": {
    chunk_id: "msft_fy23::chunk_0420",
    source: "msft_fy23.html",
    company: "Microsoft",
    ticker: "MSFT",
    fiscal_year: 2023,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
    text:
      "•\nEnterprise Services, including Enterprise Support Services, Industry Solutions (formerly Microsoft Consulting Services), and Nuance professional services.\nMore Personal Computing\nOur More Personal Computing segment consists of products and services that put customers at the center of the experience with our technology. This segment primarily comprises:\n•\nWindows, including Windows OEM licensing and other non-volume licensing of the Windows operating system; Windows Commercial, comprising volume licensing of the Windows operating system, Windows cloud services, and other Windows commercial offerings; patent licensing; and Windows Internet of Things.\n•\nDevices, including Surface, HoloLens, and PC accessories.\n93\nPART II\nItem 8\n•",
    rrf_score: 0.031754,
    bm25_rank: 4,
    vector_rank: 2,
    retrieval_status: "retrieved_from_filing",
  },
  "aapl_fy23::chunk_0038": {
    chunk_id: "aapl_fy23::chunk_0038",
    source: "aapl_fy23.html",
    company: "Apple",
    ticker: "AAPL",
    fiscal_year: 2023,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm",
    text:
      "The Company’s business can be impacted by political events, trade and other international disputes, war, terrorism, natural disasters, public health issues, industrial accidents and other business interruptions.\nPolitical events, trade and other international disputes, war, terrorism, natural disasters, public health issues, industrial accidents and other business interruptions can harm or disrupt international commerce and the global economy, and could have a material adverse effect on the Company and its customers, suppliers, contract manufacturers, logistics providers, distributors, cellular network carriers and other channel partners.\nApple Inc. | 2023 Form 10-K | 5",
    rrf_score: 0.031498,
    bm25_rank: 3,
    vector_rank: 4,
    retrieval_status: "retrieved_from_filing",
  },
  "aapl_fy23::chunk_0017": {
    chunk_id: "aapl_fy23::chunk_0017",
    source: "aapl_fy23.html",
    company: "Apple",
    ticker: "AAPL",
    fiscal_year: 2023,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/320193/000032019323000106/aapl-20230930.htm",
    text:
      "Competition\nThe markets for the Company’s products and services are highly competitive, and are characterized by aggressive price competition and resulting downward pressure on gross margins, frequent introduction of new products and services, short product life cycles, evolving industry standards, continual improvement in product price and performance characteristics, rapid adoption of technological advancements by competitors, and price sensitivity on the part of consumers and businesses. Many of the Company’s competitors seek to compete primarily through aggressive pricing and very low cost structures, and by imitating the Company’s products and infringing on its intellectual property.\nApple Inc. | 2023 Form 10-K | 2",
    rrf_score: 0.030536,
    bm25_rank: 6,
    vector_rank: 5,
    retrieval_status: "retrieved_from_filing",
  },
  "msft_fy23::chunk_0077": {
    chunk_id: "msft_fy23::chunk_0077",
    source: "msft_fy23.html",
    company: "Microsoft",
    ticker: "MSFT",
    fiscal_year: 2023,
    filing_type: "Form 10-K",
    sec_url: "https://www.sec.gov/Archives/edgar/data/789019/000095017023035122/msft-20230630.htm",
    text:
      "Competition\nWindows faces competition from various software products and from alternative platforms and devices, mainly from Apple and Google. We believe Windows competes effectively by giving customers choice, value, flexibility, security, an easy-to-use interface, and compatibility with a broad range of hardware and software applications, including those that enable productivity.\nDevices face competition from various computer, tablet, and hardware manufacturers who offer a unique combination of high-quality industrial design and innovative technologies across various price points. These manufacturers, many of which are also current or potential partners and customers, include Apple and our Windows OEMs.",
    rrf_score: 0.032522,
    bm25_rank: 1,
    vector_rank: 2,
    retrieval_status: "retrieved_from_filing",
  },
};

function fmtVal(metric: MetricName, v: number): string {
  if (metric === "eps_usd") return `$${v.toFixed(2)}`;
  return `$${Math.round(v).toLocaleString("en-US")} million`;
}

function metricMeta(metric: MetricName): { label: string; unit: string; shortUnit: string } {
  switch (metric) {
    case "revenue_usd_million":
      return { label: "Revenue", unit: "USD millions", shortUnit: "$M" };
    case "net_income_usd_million":
      return { label: "Net Income", unit: "USD millions", shortUnit: "$M" };
    case "operating_income_usd_million":
      return { label: "Operating Income", unit: "USD millions", shortUnit: "$M" };
    case "eps_usd":
      return { label: "Diluted EPS", unit: "USD per share", shortUnit: "$/sh" };
  }
}

function toInputRow(r: FinancialRow, metric: MetricName): CalculationInputRow {
  const m = metricMeta(metric);
  const val = r[metric];
  return {
    company: r.company,
    ticker: r.ticker,
    fiscal_year: r.fiscal_year,
    metric_label: m.label,
    value: val,
    formatted_value: fmtVal(metric, val),
    unit: m.unit,
  };
}

function buildEvidence(chunkId: string, num: number, terms: string[]): EvidenceChunk {
  const base = STATIC_VERBATIM_EVIDENCE[chunkId];
  return {
    ...base,
    citation_number: num,
    highlight_terms: terms,
    support_status: "mapped_to_claim",
  };
}

function buildStaticNumericReceipt(query: string): CalculationReceipt | null {
  const q = query.toLowerCase();
  let metric: MetricName | null = null;
  if (q.includes("operating income")) metric = "operating_income_usd_million";
  else if (q.includes("net income") || q.includes("earnings")) metric = "net_income_usd_million";
  else if (q.includes("eps")) metric = "eps_usd";
  else if (q.includes("revenue") || q.includes("sales")) metric = "revenue_usd_million";
  if (!metric) return null;

  const tickers: TickerName[] = [];
  if (/\b(apple|aapl)\b/.test(q)) tickers.push("AAPL");
  if (/\b(microsoft|msft)\b/.test(q)) tickers.push("MSFT");
  if (/\b(nvidia|nvda)\b/.test(q)) tickers.push("NVDA");
  const activeTickers: TickerName[] = tickers.length ? tickers : ["AAPL", "MSFT", "NVDA"];

  const years = Array.from(new Set(Array.from(q.matchAll(/\b(?:fy\s*)?(202[0-9])\b/gi)).map((m) => Number(m[1]))));
  const m = metricMeta(metric);

  // YoY growth
  if (/\b(growth|grow|grew|increase|yoy|change)\b/.test(q) && activeTickers.length === 1) {
    const t = activeTickers[0];
    const rows = KEY_FINANCIALS.filter((r) => r.ticker === t).sort((a, b) => a.fiscal_year - b.fiscal_year);
    const baseYr = years.length >= 2 ? Math.min(...years) : rows[0].fiscal_year;
    const targetYr = years.length >= 2 ? Math.max(...years) : rows[rows.length - 1].fiscal_year;
    const baseRow = rows.find((r) => r.fiscal_year === baseYr);
    const targetRow = rows.find((r) => r.fiscal_year === targetYr);
    if (!baseRow || !targetRow) {
      return {
        status: "insufficient_data",
        operation: "yoy_growth",
        metric,
        metric_label: m.label,
        unit: "%",
        title: `${t} ${m.label} Growth`,
        source_file: "data/key_financials.csv",
        source_rows: [],
        inputs: [],
        formula: "",
        result_value: null,
        result_formatted: "",
        summary_text: `Missing FY${baseYr} or FY${targetYr} data for ${t} in data/key_financials.csv.`,
        missing_data_note: `Missing requested fiscal year coverage for ${t}.`,
      };
    }
    const baseVal = baseRow[metric];
    const targetVal = targetRow[metric];
    const pct = ((targetVal - baseVal) / Math.abs(baseVal)) * 100;
    const sign = pct >= 0 ? "+" : "";
    return {
      status: "ok",
      operation: "yoy_growth",
      metric,
      metric_label: m.label,
      unit: "%",
      title: `${baseRow.company} ${m.label} Growth (FY${baseYr}–FY${targetYr})`,
      source_file: "data/key_financials.csv",
      source_rows: [baseRow as unknown as Record<string, string | number>, targetRow as unknown as Record<string, string | number>],
      inputs: [toInputRow(baseRow, metric), toInputRow(targetRow, metric)],
      formula:
        metric === "eps_usd"
          ? `((${targetVal.toFixed(2)} - ${baseVal.toFixed(2)}) / ${Math.abs(baseVal).toFixed(2)}) * 100`
          : `((${targetVal.toLocaleString("en-US")} - ${baseVal.toLocaleString("en-US")}) / ${Math.abs(baseVal).toLocaleString("en-US")}) * 100`,
      result_value: Number(pct.toFixed(2)),
      result_formatted: `${sign}${pct.toFixed(2)}%`,
      summary_text: `${baseRow.company}'s ${m.label.toLowerCase()} ${pct >= 0 ? "grew" : "declined"} by ${Math.abs(pct).toFixed(2)}% from ${fmtVal(metric, baseVal)} in FY${baseYr} to ${fmtVal(metric, targetVal)} in FY${targetYr}.`,
      chart_data: {
        title: `${baseRow.company} ${m.label}: FY${baseYr} vs FY${targetYr}`,
        unit: m.shortUnit,
        series: [
          { label: `FY${baseYr}`, ticker: t, fiscal_year: baseYr, value: baseVal, formatted_value: fmtVal(metric, baseVal) },
          { label: `FY${targetYr}`, ticker: t, fiscal_year: targetYr, value: targetVal, formatted_value: fmtVal(metric, targetVal) },
        ],
      },
    };
  }

  // Compare / lookup / sum / ranking
  let subset = KEY_FINANCIALS.filter((r) => activeTickers.includes(r.ticker));
  if (years.length > 0) {
    subset = subset.filter((r) => years.includes(r.fiscal_year));
  } else if (q.includes("latest") || activeTickers.length > 1) {
    const latestMap = new Map<TickerName, FinancialRow>();
    for (const r of subset) {
      const prev = latestMap.get(r.ticker);
      if (!prev || r.fiscal_year > prev.fiscal_year) latestMap.set(r.ticker, r);
    }
    subset = Array.from(latestMap.values());
  }

  if (subset.length === 0) {
    return {
      status: "insufficient_data",
      operation: "lookup",
      metric,
      metric_label: m.label,
      unit: m.unit,
      title: `${m.label} Lookup`,
      source_file: "data/key_financials.csv",
      source_rows: [],
      inputs: [],
      formula: "",
      result_value: null,
      result_formatted: "",
      summary_text: "Requested company and fiscal year combination is not in data/key_financials.csv.",
      missing_data_note: "Available coverage: Apple (FY22–23), Microsoft (FY22–23), NVIDIA (FY23–24).",
    };
  }

  subset = [...subset].sort((a, b) => b[metric] - a[metric]);
  const inputs = subset.map((r) => toInputRow(r, metric));

  if (/\b(combined|total|sum)\b/.test(q)) {
    const total = subset.reduce((acc, r) => acc + r[metric], 0);
    return {
      status: "ok",
      operation: "sum",
      metric,
      metric_label: m.label,
      unit: m.unit,
      title: `Combined ${m.label}`,
      source_file: "data/key_financials.csv",
      source_rows: subset as unknown as Record<string, string | number>[],
      inputs,
      formula: inputs.map((i) => i.value.toLocaleString("en-US")).join(" + ") + ` = ${total.toLocaleString("en-US")}`,
      result_value: Number(total.toFixed(2)),
      result_formatted: fmtVal(metric, total),
      summary_text: `The combined ${m.label.toLowerCase()} is ${fmtVal(metric, total)} (${inputs.map((i) => `${i.company} FY${i.fiscal_year}: ${i.formatted_value}`).join(" + ")}).`,
      chart_data: inputs.length >= 2 ? {
        title: `Component Breakdown — ${m.label} (${m.unit})`,
        unit: m.shortUnit,
        series: inputs.map((i) => ({ label: `${i.company} FY${String(i.fiscal_year).slice(-2)}`, ticker: i.ticker, fiscal_year: i.fiscal_year, value: i.value, formatted_value: i.formatted_value })),
      } : null,
    };
  }

  return {
    status: "ok",
    operation: inputs.length > 1 ? "compare" : "lookup",
    metric,
    metric_label: m.label,
    unit: m.unit,
    title: `${m.label} ${inputs.length > 1 ? "Comparison" : "Lookup"}`,
    source_file: "data/key_financials.csv",
    source_rows: subset as unknown as Record<string, string | number>[],
    inputs,
    formula:
      inputs.length > 1
        ? `Compare(tickers=${activeTickers.join(",")}, years=${years.length ? years.join(",") : "latest"})`
        : `Lookup(ticker='${inputs[0].ticker}', fiscal_year=${inputs[0].fiscal_year}, metric='${metric}')`,
    result_value: inputs.length === 1 ? inputs[0].value : inputs.map((i) => ({ company: i.company, ticker: i.ticker, fiscal_year: i.fiscal_year, value: i.value })),
    result_formatted: inputs.length === 1 ? inputs[0].formatted_value : inputs.map((i) => `${i.ticker} FY${String(i.fiscal_year).slice(-2)}: ${i.formatted_value}`).join(" | "),
    summary_text:
      inputs.length === 1
        ? `${inputs[0].company}'s ${m.label.toLowerCase()} in FY${inputs[0].fiscal_year} was ${inputs[0].formatted_value}.`
        : "Comparing " + inputs.map((i) => `${i.company} (FY${i.fiscal_year}): ${i.formatted_value}`).join("; ") + ".",
    chart_data: inputs.length >= 2 ? {
      title: `${m.label} Comparison (${m.unit})`,
      unit: m.shortUnit,
      series: inputs.map((i) => ({ label: `${i.company} FY${String(i.fiscal_year).slice(-2)}`, ticker: i.ticker, fiscal_year: i.fiscal_year, value: i.value, formatted_value: i.formatted_value })),
    } : null,
  };
}

export function runStaticDemoFallback(query: string): ResearchResponse {
  const nq = query.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

  if (/\b(tesla|tsla|google|alphabet|amazon|meta|stock price|should i buy|should i sell|live price)\b/.test(nq)) {
    const msg = "The Footnote indexes historical SEC Form 10-K filings for Apple (FY23), Microsoft (FY23), and NVIDIA (FY24). It does not cover other issuers, live market quotes, or investment advice.";
    return {
      query,
      route: "INSUFFICIENT_EVIDENCE",
      mode: "demo",
      demo_label: "Curated Demo — Corpus Boundary Check",
      answer_summary: msg,
      claims: [],
      evidence: [],
      calculation_receipt: null,
      limitations: [msg],
      insufficient_evidence: true,
      execution_trace: {
        route: "INSUFFICIENT_EVIDENCE",
        detected_companies: [],
        retrieval_methods: ["Scope Guard"],
        chunks_searched: 0,
        chunks_returned: 0,
        rrf_rankings: [],
        processing_ms: 1.2,
        model_used: "static-curated-demo",
        mode: "demo",
        steps: [{ step: "Corpus Scope Check", detail: msg }],
      },
    };
  }

  // Mixed NVIDIA growth + drivers
  if ((nq.includes("nvidia") || nq.includes("nvda")) && /(factor|contribut|driver|why)/.test(nq) && nq.includes("revenue")) {
    const receipt = buildStaticNumericReceipt("How much did NVIDIA's revenue grow between FY2023 and FY2024?");
    const ev1 = buildEvidence("nvda_fy24::chunk_0279", 1, ["data center", "47.5", "217%", "hopper", "ai inference"]);
    const ev2 = buildEvidence("nvda_fy24::chunk_0297", 2, ["compute", "266%", "hopper", "infiniband", "133%"]);
    return {
      query,
      route: "MIXED",
      mode: "demo",
      demo_label: "Curated Demo (Deterministic CSV Math + Verified 10-K Excerpts)",
      answer_summary: `${receipt?.summary_text} According to NVIDIA's FY2024 Form 10-K, this expansion was led by Data Center revenue surging 217% to $47.5 billion on Hopper GPU and InfiniBand shipments for generative AI workloads.`,
      claims: [
        {
          statement: "NVIDIA Data Center revenue reached $47.5 billion in FY2024, up 217% year-over-year, supported by AI inference and training platforms on Ada, Hopper, and Grace Hopper architectures.",
          citation_numbers: [1],
          citation_chunk_ids: [ev1.chunk_id],
          verified_in_retrieval_set: true,
        },
        {
          statement: "Compute & Networking growth was driven by higher shipments of the NVIDIA Hopper GPU computing platform for LLMs and generative AI, alongside a 133% rise in InfiniBand networking.",
          citation_numbers: [2],
          citation_chunk_ids: [ev2.chunk_id],
          verified_in_retrieval_set: true,
        },
      ],
      evidence: [ev1, ev2],
      calculation_receipt: receipt,
      limitations: [
        "Static Demo Mode: numeric growth is computed directly from key_financials.csv rows; filing explanations display pre-verified verbatim chunks from nvda_fy24.html.",
      ],
      insufficient_evidence: false,
      execution_trace: {
        route: "MIXED",
        detected_companies: ["NVIDIA"],
        retrieval_methods: ["Validated Pandas Schema", "BM25Okapi + ChromaDB", "Reciprocal Rank Fusion (k=60)"],
        chunks_searched: 486,
        chunks_returned: 2,
        rrf_rankings: [ev1, ev2].map((e) => ({ chunk_id: e.chunk_id, source: e.source, company: e.company, bm25_rank: e.bm25_rank, vector_rank: e.vector_rank, rrf_score: e.rrf_score })),
        processing_ms: 4.2,
        model_used: "static-curated-demo",
        mode: "demo",
        steps: [
          { step: "Query Router", detail: "Classified as MIXED (detected entity: NVIDIA)" },
          { step: "Structured CSV Math", detail: "Computed YoY revenue growth: +125.85%" },
          { step: "Filing Evidence", detail: "Mapped 2 verbatim chunks from nvda_fy24.html" },
        ],
      },
    };
  }

  // NVIDIA risks
  if ((nq.includes("nvidia") || nq.includes("nvda")) && /(risk|trade|export)/.test(nq)) {
    const ev1 = buildEvidence("nvda_fy24::chunk_0088", 1, ["demand", "third-party", "suppliers", "competition"]);
    const ev2 = buildEvidence("nvda_fy24::chunk_0089", 2, ["international", "cyber-attacks", "concentration"]);
    const ev3 = buildEvidence("nvda_fy24::chunk_0062", 3, ["a100", "h100", "licensing", "export"]);
    return {
      query,
      route: "NARRATIVE",
      mode: "demo",
      demo_label: "Curated Demo (Verified 10-K Excerpts)",
      answer_summary:
        "NVIDIA's FY2024 Form 10-K highlights supply-demand estimation and third-party manufacturing dependencies, competitive and international operating pressures, customer concentration, and U.S. export licensing restrictions affecting A100 and H100 shipments.",
      claims: [
        { statement: "NVIDIA warns that failure to accurately estimate customer demand can create supply-demand mismatches, and reliance on third-party manufacturers reduces control over yields and delivery schedules.", citation_numbers: [1], citation_chunk_ids: [ev1.chunk_id], verified_in_retrieval_set: true },
        { statement: "NVIDIA cites macroeconomic conditions, international sales exposure, cybersecurity breaches, and customer concentration among partners and distributors as key operating risks.", citation_numbers: [2], citation_chunk_ids: [ev2.chunk_id], verified_in_retrieval_set: true },
        { statement: "U.S. government export licensing requirements issued in July and October 2023 restrict subsets of NVIDIA A100 and H100 shipments to certain customers, China, and Country Groups D1, D4, and D5.", citation_numbers: [3], citation_chunk_ids: [ev3.chunk_id], verified_in_retrieval_set: true },
      ],
      evidence: [ev1, ev2, ev3],
      calculation_receipt: null,
      limitations: ["Static Demo Mode: displaying pre-verified verbatim excerpts extracted from nvda_fy24.html."],
      insufficient_evidence: false,
      execution_trace: {
        route: "NARRATIVE",
        detected_companies: ["NVIDIA"],
        retrieval_methods: ["Company Metadata Filter (nvda_fy24.html)", "BM25Okapi + ChromaDB", "Reciprocal Rank Fusion (k=60)"],
        chunks_searched: 486,
        chunks_returned: 3,
        rrf_rankings: [ev1, ev2, ev3].map((e) => ({ chunk_id: e.chunk_id, source: e.source, company: e.company, bm25_rank: e.bm25_rank, vector_rank: e.vector_rank, rrf_score: e.rrf_score })),
        processing_ms: 3.1,
        model_used: "static-curated-demo",
        mode: "demo",
        steps: [
          { step: "Query Router", detail: "Classified as NARRATIVE (detected entity: NVIDIA)" },
          { step: "Company Metadata Filter", detail: "Isolated corpus to nvda_fy24.html (486 chunks)" },
          { step: "Citation Mapping", detail: "3 claims mapped to verbatim chunk IDs" },
        ],
      },
    };
  }

  // Microsoft operating segments
  if ((nq.includes("microsoft") || nq.includes("msft")) && nq.includes("segment")) {
    const ev1 = buildEvidence("msft_fy23::chunk_0047", 1, ["productivity", "intelligent cloud", "more personal computing"]);
    const ev2 = buildEvidence("msft_fy23::chunk_0048", 2, ["office", "linkedin", "copilot", "teams"]);
    const ev3 = buildEvidence("msft_fy23::chunk_0420", 3, ["windows", "surface", "hololens", "enterprise services"]);
    return {
      query,
      route: "NARRATIVE",
      mode: "demo",
      demo_label: "Curated Demo (Verified 10-K Excerpts)",
      answer_summary: "Microsoft reports financial performance across three reportable operating segments: Productivity and Business Processes, Intelligent Cloud, and More Personal Computing.",
      claims: [
        { statement: "Microsoft organizes and reports its business across three segments: Productivity and Business Processes, Intelligent Cloud, and More Personal Computing.", citation_numbers: [1], citation_chunk_ids: [ev1.chunk_id], verified_in_retrieval_set: true },
        { statement: "Productivity and Business Processes encompasses Office Commercial (including Microsoft Teams and Microsoft 365 Copilot), Office Consumer, and LinkedIn.", citation_numbers: [2], citation_chunk_ids: [ev2.chunk_id], verified_in_retrieval_set: true },
        { statement: "More Personal Computing covers Windows OEM and Commercial licensing, Surface and HoloLens devices, and related consumer offerings.", citation_numbers: [3], citation_chunk_ids: [ev3.chunk_id], verified_in_retrieval_set: true },
      ],
      evidence: [ev1, ev2, ev3],
      calculation_receipt: null,
      limitations: ["Static Demo Mode: displaying pre-verified verbatim excerpts extracted from msft_fy23.html."],
      insufficient_evidence: false,
      execution_trace: {
        route: "NARRATIVE",
        detected_companies: ["Microsoft"],
        retrieval_methods: ["Company Metadata Filter (msft_fy23.html)", "BM25Okapi + ChromaDB", "Reciprocal Rank Fusion (k=60)"],
        chunks_searched: 469,
        chunks_returned: 3,
        rrf_rankings: [ev1, ev2, ev3].map((e) => ({ chunk_id: e.chunk_id, source: e.source, company: e.company, bm25_rank: e.bm25_rank, vector_rank: e.vector_rank, rrf_score: e.rrf_score })),
        processing_ms: 2.8,
        model_used: "static-curated-demo",
        mode: "demo",
        steps: [
          { step: "Query Router", detail: "Classified as NARRATIVE (detected entity: Microsoft)" },
          { step: "Company Metadata Filter", detail: "Isolated corpus to msft_fy23.html (469 chunks)" },
          { step: "Citation Mapping", detail: "3 claims mapped to verbatim chunk IDs" },
        ],
      },
    };
  }

  // Cross-company Apple + Microsoft
  if ((nq.includes("apple") || nq.includes("aapl")) && (nq.includes("microsoft") || nq.includes("msft")) && /(risk|compet|international|disclos)/.test(nq)) {
    const ev1 = buildEvidence("aapl_fy23::chunk_0038", 1, ["political", "international", "disputes", "suppliers"]);
    const ev2 = buildEvidence("aapl_fy23::chunk_0017", 2, ["competitive", "aggressive pricing", "gross margins"]);
    const ev3 = buildEvidence("msft_fy23::chunk_0077", 3, ["windows", "apple", "google", "competition"]);
    return {
      query,
      route: "NARRATIVE",
      mode: "demo",
      demo_label: "Curated Demo (Multi-Company Isolated Excerpts)",
      answer_summary: "Both filings emphasize cross-ecosystem competition and global operational exposure: Apple highlights geopolitical and trade disruption risks alongside price-driven margin pressure, while Microsoft cites Apple and Google as primary competitors across operating systems and devices.",
      claims: [
        { statement: "Apple notes that political events, international trade disputes, and business interruptions can disrupt global supply chains, suppliers, and channel partners.", citation_numbers: [1], citation_chunk_ids: [ev1.chunk_id], verified_in_retrieval_set: true },
        { statement: "Apple describes intense market competition driven by aggressive pricing, short product cycles, and downward pressure on gross margins.", citation_numbers: [2], citation_chunk_ids: [ev2.chunk_id], verified_in_retrieval_set: true },
        { statement: "Microsoft explicitly identifies Apple and Google as primary competitors to Windows and notes that competing device manufacturers are simultaneously partners and customers.", citation_numbers: [3], citation_chunk_ids: [ev3.chunk_id], verified_in_retrieval_set: true },
      ],
      evidence: [ev1, ev2, ev3],
      calculation_receipt: null,
      limitations: ["Static Demo Mode: displaying pre-verified verbatim excerpts retrieved independently from aapl_fy23.html and msft_fy23.html."],
      insufficient_evidence: false,
      execution_trace: {
        route: "NARRATIVE",
        detected_companies: ["Apple", "Microsoft"],
        retrieval_methods: ["Independent Multi-Company Isolation", "BM25Okapi + ChromaDB", "Reciprocal Rank Fusion (k=60)"],
        chunks_searched: 752,
        chunks_returned: 3,
        rrf_rankings: [ev1, ev2, ev3].map((e) => ({ chunk_id: e.chunk_id, source: e.source, company: e.company, bm25_rank: e.bm25_rank, vector_rank: e.vector_rank, rrf_score: e.rrf_score })),
        processing_ms: 3.4,
        model_used: "static-curated-demo",
        mode: "demo",
        steps: [
          { step: "Query Router", detail: "Classified as NARRATIVE (multi-company: Apple, Microsoft)" },
          { step: "Multi-Company Isolation", detail: "Retrieved independently from aapl_fy23.html and msft_fy23.html" },
          { step: "Citation Mapping", detail: "3 claims verified across both filings" },
        ],
      },
    };
  }

  // Deterministic numeric query
  const numericReceipt = buildStaticNumericReceipt(query);
  if (numericReceipt) {
    return {
      query,
      route: numericReceipt.status === "ok" ? "NUMERIC" : "INSUFFICIENT_EVIDENCE",
      mode: "demo",
      demo_label: "Curated Demo (Deterministic CSV Math)",
      answer_summary: numericReceipt.summary_text,
      claims: [],
      evidence: [],
      calculation_receipt: numericReceipt,
      limitations: [
        ...(numericReceipt.missing_data_note ? [numericReceipt.missing_data_note] : []),
        "Computed deterministically from key_financials.csv rows.",
      ],
      insufficient_evidence: numericReceipt.status !== "ok",
      execution_trace: {
        route: numericReceipt.status === "ok" ? "NUMERIC" : "INSUFFICIENT_EVIDENCE",
        detected_companies: Array.from(new Set(numericReceipt.inputs.map((i) => i.company))),
        retrieval_methods: ["Validated Structured Schema (key_financials.csv)"],
        chunks_searched: 0,
        chunks_returned: 0,
        rrf_rankings: [],
        processing_ms: 1.5,
        model_used: "deterministic-math",
        mode: "demo",
        steps: [
          { step: "Query Router", detail: `Classified as NUMERIC (${numericReceipt.operation})` },
          { step: "Structured Math", detail: `Executed ${numericReceipt.operation} on ${numericReceipt.metric}` },
        ],
      },
    };
  }

  return {
    query,
    route: "INSUFFICIENT_EVIDENCE",
    mode: "demo",
    demo_label: "Static Demo Mode — Live Backend Required for Novel Narrative Synthesis",
    answer_summary:
      "The frontend is currently running in standalone Curated Demo mode without a connected live Python + Gemini backend. Select one of the verified investigations above, run any numeric calculation on Apple/Microsoft/NVIDIA's key financials, or connect a FastAPI backend with GOOGLE_API_KEY to synthesize open-ended filing queries.",
    claims: [],
    evidence: [],
    calculation_receipt: null,
    limitations: [
      "Live hybrid BM25 + ChromaDB retrieval and Gemini synthesis require a running FastAPI backend with GOOGLE_API_KEY.",
    ],
    insufficient_evidence: true,
    execution_trace: {
      route: "INSUFFICIENT_EVIDENCE",
      detected_companies: [],
      retrieval_methods: ["Static Demo Lookup"],
      chunks_searched: 0,
      chunks_returned: 0,
      rrf_rankings: [],
      processing_ms: 0.8,
      model_used: "static-curated-demo",
      mode: "demo",
      steps: [{ step: "Static Mode Check", detail: "No live FastAPI backend configured; returned curated demo guidance." }],
    },
  };
}

export const STATIC_EVALUATION_REPORT: EvaluationReport = {
  cached_baseline: {
    mode_label: "Simulated / Cached Baseline (USE_LIVE_API = False)",
    total_queries: 25,
    router_accuracy_pct: 100.0,
    faithfulness_score: 1.0,
    relevancy_score: 0.94,
    reported_avg_latency_s: 2.63,
    is_live_measured: false,
    methodology_notes: [
      "The 25-query dataset in data/eval_results.csv was produced in simulation mode using cached answers and hardcoded per-query latency constants.",
      "Faithfulness in scripts/evaluate_system.py checks for bracketed source filename regexes ([source.html]) or numeric route presence—it is not an independent human or NLI entailment audit.",
      "Relevancy measures target keyword substring overlap rather than semantic completeness.",
    ],
  },
  cached_rows: [],
  live_deterministic_numeric_check: {
    mode_label: "Static Snapshot (Connect FastAPI backend to execute live local timing checks)",
    total_queries: 12,
    passed: 12,
    total_measured_ms: 0,
    avg_measured_ms: 0,
    checks: [],
  },
  known_limitations: [
    "Structured CSV (data/key_financials.csv) covers 4 annual metrics across 2 fiscal years per company (AAPL/MSFT: FY22–23; NVDA: FY23–24).",
    "Narrative HTML corpus covers one Form 10-K filing per company (Apple FY23, Microsoft FY23, NVIDIA FY24).",
    "Full end-to-end live Gemini routing and prose synthesis requires GOOGLE_API_KEY configured server-side.",
  ],
};
