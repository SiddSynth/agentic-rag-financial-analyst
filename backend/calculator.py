"""Validated structured financial calculation engine (replaces unsafe eval)."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional, Union

import pandas as pd
from pydantic import BaseModel, Field, field_validator

from backend.corpus import DATA_DIR, detect_tickers, detect_years

MetricName = Literal[
    "revenue_usd_million",
    "net_income_usd_million",
    "operating_income_usd_million",
    "eps_usd",
]

OperationName = Literal[
    "lookup",
    "compare",
    "yoy_growth",
    "sum",
    "difference",
    "ratio",
    "ranking",
]

TickerName = Literal["AAPL", "MSFT", "NVDA"]

METRIC_METADATA: Dict[str, Dict[str, str]] = {
    "revenue_usd_million": {
        "label": "Revenue",
        "unit": "USD millions",
        "short_unit": "$M",
        "prefix": "$",
        "suffix": " million",
    },
    "net_income_usd_million": {
        "label": "Net Income",
        "unit": "USD millions",
        "short_unit": "$M",
        "prefix": "$",
        "suffix": " million",
    },
    "operating_income_usd_million": {
        "label": "Operating Income",
        "unit": "USD millions",
        "short_unit": "$M",
        "prefix": "$",
        "suffix": " million",
    },
    "eps_usd": {
        "label": "Diluted EPS",
        "unit": "USD per share",
        "short_unit": "$/sh",
        "prefix": "$",
        "suffix": "",
    },
}

TICKER_COMPANY_NAMES: Dict[str, str] = {
    "AAPL": "Apple",
    "MSFT": "Microsoft",
    "NVDA": "NVIDIA",
}


class CalculationRequest(BaseModel):
    """Explicit schema for validated financial operations."""

    operation: OperationName
    metric: MetricName
    secondary_metric: Optional[MetricName] = None
    tickers: List[TickerName] = Field(default_factory=list)
    fiscal_years: List[int] = Field(default_factory=list)
    base_year: Optional[int] = None
    target_year: Optional[int] = None
    use_latest_per_company: bool = False
    ascending: bool = False

    @field_validator("fiscal_years")
    @classmethod
    def validate_years(cls, v: List[int]) -> List[int]:
        for yr in v:
            if yr < 2000 or yr > 2100:
                raise ValueError(f"Invalid fiscal year: {yr}")
        return v


class CalculationInputRow(BaseModel):
    company: str
    ticker: str
    fiscal_year: int
    metric_label: str
    value: float
    formatted_value: str
    unit: str


class ChartBarDatum(BaseModel):
    label: str
    ticker: str
    fiscal_year: int
    value: float
    formatted_value: str


class ChartData(BaseModel):
    title: str
    unit: str
    series: List[ChartBarDatum]


class CalculationReceipt(BaseModel):
    status: Literal["ok", "insufficient_data", "invalid_request"]
    operation: OperationName
    metric: MetricName
    metric_label: str
    unit: str
    title: str
    source_file: str = "data/key_financials.csv"
    source_rows: List[Dict[str, Any]] = Field(default_factory=list)
    inputs: List[CalculationInputRow] = Field(default_factory=list)
    formula: str = ""
    result_value: Optional[Union[float, List[Dict[str, Any]]]] = None
    result_formatted: str = ""
    summary_text: str = ""
    missing_data_note: Optional[str] = None
    chart_data: Optional[ChartData] = None


def load_financials_df(csv_path: Optional[Path] = None) -> pd.DataFrame:
    path = csv_path or (DATA_DIR / "key_financials.csv")
    return pd.read_csv(path)


def format_metric_value(metric: MetricName, value: float) -> str:
    meta = METRIC_METADATA[metric]
    if metric == "eps_usd":
        return f"${value:,.2f}"
    if float(value).is_integer():
        return f"${int(value):,} million"
    return f"${value:,.2f} million"


def _row_to_input(row: pd.Series, metric: MetricName) -> CalculationInputRow:
    meta = METRIC_METADATA[metric]
    val = float(row[metric])
    return CalculationInputRow(
        company=str(row["company"]),
        ticker=str(row["ticker"]),
        fiscal_year=int(row["fiscal_year"]),
        metric_label=meta["label"],
        value=val,
        formatted_value=format_metric_value(metric, val),
        unit=meta["unit"],
    )


def _available_years_text(df: pd.DataFrame, ticker: Optional[str] = None) -> str:
    if ticker:
        sub = df[df["ticker"] == ticker]
        yrs = sorted(sub["fiscal_year"].astype(int).unique().tolist())
        return f"{TICKER_COMPANY_NAMES.get(ticker, ticker)} ({ticker}): {', '.join(f'FY{y}' for y in yrs)}"
    parts = []
    for t in ["AAPL", "MSFT", "NVDA"]:
        sub = df[df["ticker"] == t]
        yrs = sorted(sub["fiscal_year"].astype(int).unique().tolist())
        parts.append(f"{TICKER_COMPANY_NAMES[t]} ({', '.join(f'FY{y}' for y in yrs)})")
    return "; ".join(parts)


def execute_calculation(df: pd.DataFrame, req: CalculationRequest) -> CalculationReceipt:
    """Execute a validated CalculationRequest using predefined Pandas operations only."""
    meta = METRIC_METADATA[req.metric]
    metric_label = meta["label"]
    unit = meta["unit"]
    tickers = list(dict.fromkeys(req.tickers)) if req.tickers else sorted(df["ticker"].unique().tolist())

    # Validate tickers exist in dataframe
    valid_tickers = set(df["ticker"].unique().tolist())
    unknown = [t for t in tickers if t not in valid_tickers]
    if unknown:
        return CalculationReceipt(
            status="invalid_request",
            operation=req.operation,
            metric=req.metric,
            metric_label=metric_label,
            unit=unit,
            title=f"{metric_label} Calculation",
            missing_data_note=f"Unsupported ticker(s): {', '.join(unknown)}. Supported: AAPL, MSFT, NVDA.",
            summary_text=f"Unsupported ticker(s): {', '.join(unknown)}.",
        )

    if req.operation == "lookup":
        subset = df[df["ticker"].isin(tickers)].copy()
        if req.fiscal_years:
            subset = subset[subset["fiscal_year"].isin(req.fiscal_years)]
        elif req.use_latest_per_company:
            subset = subset.sort_values("fiscal_year").groupby("ticker", as_index=False).last()
        else:
            subset = subset.sort_values("fiscal_year")

        if subset.empty or (req.fiscal_years and len(subset) < len(tickers) * len(req.fiscal_years)):
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit=unit,
                title=f"{metric_label} Lookup",
                missing_data_note=(
                    f"Requested data not found in data/key_financials.csv. "
                    f"Available coverage: {_available_years_text(df)}."
                ),
                summary_text=(
                    f"The structured dataset does not contain {metric_label.lower()} data for the requested "
                    f"company and fiscal year combination. Available coverage: {_available_years_text(df)}."
                ),
            )

        subset = subset.sort_values(["ticker", "fiscal_year"])
        inputs = [_row_to_input(row, req.metric) for _, row in subset.iterrows()]
        rows = subset.to_dict(orient="records")
        if len(inputs) == 1:
            inp = inputs[0]
            result_val = inp.value
            result_fmt = inp.formatted_value
            formula = f"Lookup(ticker='{inp.ticker}', fiscal_year={inp.fiscal_year}, metric='{req.metric}')"
            summary = f"{inp.company}'s {metric_label.lower()} in FY{inp.fiscal_year} was {inp.formatted_value}."
        else:
            result_val = [
                {"company": inp.company, "ticker": inp.ticker, "fiscal_year": inp.fiscal_year, "value": inp.value}
                for inp in inputs
            ]
            result_fmt = "; ".join(f"{i.company} FY{i.fiscal_year}: {i.formatted_value}" for i in inputs)
            formula = f"Lookup(tickers={tickers}, fiscal_years={sorted(subset['fiscal_year'].unique().tolist())}, metric='{req.metric}')"
            summary = "; ".join(f"{i.company} FY{i.fiscal_year} {metric_label.lower()} was {i.formatted_value}" for i in inputs) + "."

        chart = None
        if len(inputs) >= 2:
            chart = ChartData(
                title=f"{metric_label} ({unit})",
                unit=meta["short_unit"],
                series=[
                    ChartBarDatum(
                        label=f"{i.company} FY{str(i.fiscal_year)[-2:]}",
                        ticker=i.ticker,
                        fiscal_year=i.fiscal_year,
                        value=i.value,
                        formatted_value=i.formatted_value,
                    )
                    for i in inputs
                ],
            )

        return CalculationReceipt(
            status="ok",
            operation=req.operation,
            metric=req.metric,
            metric_label=metric_label,
            unit=unit,
            title=f"{', '.join(TICKER_COMPANY_NAMES[t] for t in tickers)} — {metric_label}",
            source_rows=rows,
            inputs=inputs,
            formula=formula,
            result_value=result_val,
            result_formatted=result_fmt,
            summary_text=summary,
            chart_data=chart,
        )

    if req.operation == "yoy_growth":
        if len(tickers) != 1:
            return CalculationReceipt(
                status="invalid_request",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit="%",
                title=f"{metric_label} YoY Growth",
                missing_data_note="Year-over-year growth requires exactly one company ticker.",
                summary_text="Please specify a single company for year-over-year growth calculation.",
            )
        ticker = tickers[0]
        comp_df = df[df["ticker"] == ticker].sort_values("fiscal_year")
        if req.base_year is not None and req.target_year is not None:
            base_yr, target_yr = req.base_year, req.target_year
        elif len(req.fiscal_years) >= 2:
            yrs = sorted(req.fiscal_years)
            base_yr, target_yr = yrs[0], yrs[-1]
        elif len(comp_df) >= 2:
            yrs = comp_df["fiscal_year"].astype(int).tolist()
            base_yr, target_yr = yrs[-2], yrs[-1]
        else:
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit="%",
                title=f"{TICKER_COMPANY_NAMES[ticker]} {metric_label} Growth",
                missing_data_note=f"Need two fiscal years for {TICKER_COMPANY_NAMES[ticker]}. Available: {_available_years_text(df, ticker)}.",
                summary_text=f"Insufficient fiscal year coverage to compute YoY growth for {TICKER_COMPANY_NAMES[ticker]}.",
            )

        base_rows = comp_df[comp_df["fiscal_year"] == base_yr]
        target_rows = comp_df[comp_df["fiscal_year"] == target_yr]
        if base_rows.empty or target_rows.empty:
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit="%",
                title=f"{TICKER_COMPANY_NAMES[ticker]} {metric_label} Growth",
                missing_data_note=(
                    f"Missing FY{base_yr} or FY{target_yr} for {TICKER_COMPANY_NAMES[ticker]}. "
                    f"Available: {_available_years_text(df, ticker)}."
                ),
                summary_text=(
                    f"Cannot compute FY{base_yr} to FY{target_yr} growth for {TICKER_COMPANY_NAMES[ticker]} "
                    f"because one or both years are absent from data/key_financials.csv "
                    f"(available: {_available_years_text(df, ticker)})."
                ),
            )

        base_row = base_rows.iloc[0]
        target_row = target_rows.iloc[0]
        base_val = float(base_row[req.metric])
        target_val = float(target_row[req.metric])
        if base_val == 0:
            return CalculationReceipt(
                status="invalid_request",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit="%",
                title=f"{TICKER_COMPANY_NAMES[ticker]} {metric_label} Growth",
                source_rows=[base_row.to_dict(), target_row.to_dict()],
                inputs=[_row_to_input(base_row, req.metric), _row_to_input(target_row, req.metric)],
                missing_data_note="Division by zero: base year metric value is 0.",
                summary_text="Cannot compute percentage growth because the base fiscal year value is zero.",
            )

        growth_pct = ((target_val - base_val) / abs(base_val)) * 100.0
        direction = "grew" if growth_pct >= 0 else "declined"
        sign = "+" if growth_pct >= 0 else ""
        base_fmt = format_metric_value(req.metric, base_val)
        target_fmt = format_metric_value(req.metric, target_val)

        if req.metric == "eps_usd":
            formula = f"(({target_val:,.2f} - {base_val:,.2f}) / {abs(base_val):,.2f}) * 100"
        else:
            formula = f"(({int(target_val):,} - {int(base_val):,}) / {int(abs(base_val)):,}) * 100"

        inputs = [_row_to_input(base_row, req.metric), _row_to_input(target_row, req.metric)]
        chart = ChartData(
            title=f"{TICKER_COMPANY_NAMES[ticker]} {metric_label}: FY{base_yr} vs FY{target_yr}",
            unit=meta["short_unit"],
            series=[
                ChartBarDatum(
                    label=f"FY{base_yr}",
                    ticker=ticker,
                    fiscal_year=base_yr,
                    value=base_val,
                    formatted_value=base_fmt,
                ),
                ChartBarDatum(
                    label=f"FY{target_yr}",
                    ticker=ticker,
                    fiscal_year=target_yr,
                    value=target_val,
                    formatted_value=target_fmt,
                ),
            ],
        )

        return CalculationReceipt(
            status="ok",
            operation=req.operation,
            metric=req.metric,
            metric_label=metric_label,
            unit="%",
            title=f"{TICKER_COMPANY_NAMES[ticker]} {metric_label} Growth (FY{base_yr}–FY{target_yr})",
            source_rows=[base_row.to_dict(), target_row.to_dict()],
            inputs=inputs,
            formula=formula,
            result_value=round(growth_pct, 2),
            result_formatted=f"{sign}{growth_pct:.2f}%",
            summary_text=(
                f"{TICKER_COMPANY_NAMES[ticker]}'s {metric_label.lower()} {direction} by "
                f"{abs(growth_pct):.2f}% from {base_fmt} in FY{base_yr} "
                f"to {target_fmt} in FY{target_yr}."
            ),
            chart_data=chart,
        )

    if req.operation in ("compare", "ranking"):
        if req.use_latest_per_company:
            subset = (
                df[df["ticker"].isin(tickers)]
                .sort_values("fiscal_year")
                .groupby("ticker", as_index=False)
                .last()
            )
        elif req.fiscal_years:
            subset = df[(df["ticker"].isin(tickers)) & (df["fiscal_year"].isin(req.fiscal_years))].copy()
        else:
            subset = df[df["ticker"].isin(tickers)].copy()

        if subset.empty:
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit=unit,
                title=f"{metric_label} Comparison",
                missing_data_note=f"No matching records found. Available coverage: {_available_years_text(df)}.",
                summary_text=f"No structured rows matched the requested comparison. Available coverage: {_available_years_text(df)}.",
            )

        if req.operation == "ranking":
            subset = subset.sort_values(req.metric, ascending=req.ascending)
        else:
            subset = subset.sort_values(["fiscal_year", req.metric], ascending=[True, False])

        # Note if any requested ticker is missing for a specified year
        missing_note = None
        if req.fiscal_years and len(req.fiscal_years) == 1:
            yr = req.fiscal_years[0]
            present = set(subset["ticker"].tolist())
            absent = [t for t in tickers if t not in present]
            if absent:
                missing_note = (
                    f"{', '.join(TICKER_COMPANY_NAMES[t] for t in absent)} has no FY{yr} row in "
                    f"data/key_financials.csv ({_available_years_text(df)})."
                )

        inputs = [_row_to_input(row, req.metric) for _, row in subset.iterrows()]
        rows = subset.to_dict(orient="records")
        result_list = [
            {
                "company": i.company,
                "ticker": i.ticker,
                "fiscal_year": i.fiscal_year,
                "value": i.value,
                "formatted_value": i.formatted_value,
            }
            for i in inputs
        ]
        if req.operation == "ranking":
            top = inputs[0]
            adj = "lowest" if req.ascending else "highest"
            summary = (
                f"{top.company} recorded the {adj} {metric_label.lower()} "
                f"in FY{top.fiscal_year} at {top.formatted_value}, followed by "
                + ", ".join(f"{i.company} ({i.formatted_value})" for i in inputs[1:])
                + "."
                if len(inputs) > 1
                else f"{top.company}'s {metric_label.lower()} in FY{top.fiscal_year} was {top.formatted_value}."
            )
            result_fmt = f"{top.company}: {top.formatted_value}"
            formula = f"Sort(metric='{req.metric}', ascending={req.ascending}).iloc[0]"
        else:
            summary = "Comparing " + "; ".join(
                f"{i.company} (FY{i.fiscal_year}): {i.formatted_value}" for i in inputs
            ) + "."
            result_fmt = " | ".join(f"{i.ticker} FY{str(i.fiscal_year)[-2:]}: {i.formatted_value}" for i in inputs)
            formula = f"Compare(tickers={tickers}, years={req.fiscal_years or 'latest'}, metric='{req.metric}')"

        chart = (
            ChartData(
                title=f"{metric_label} Comparison ({unit})",
                unit=meta["short_unit"],
                series=[
                    ChartBarDatum(
                        label=f"{i.company} FY{str(i.fiscal_year)[-2:]}",
                        ticker=i.ticker,
                        fiscal_year=i.fiscal_year,
                        value=i.value,
                        formatted_value=i.formatted_value,
                    )
                    for i in inputs
                ],
            )
            if len(inputs) >= 2
            else None
        )

        return CalculationReceipt(
            status="ok",
            operation=req.operation,
            metric=req.metric,
            metric_label=metric_label,
            unit=unit,
            title=f"{metric_label} {'Ranking' if req.operation == 'ranking' else 'Comparison'}",
            source_rows=rows,
            inputs=inputs,
            formula=formula,
            result_value=result_list,
            result_formatted=result_fmt,
            summary_text=summary,
            missing_data_note=missing_note,
            chart_data=chart,
        )

    if req.operation == "sum":
        subset = df[df["ticker"].isin(tickers)].copy()
        if req.fiscal_years:
            subset = subset[subset["fiscal_year"].isin(req.fiscal_years)]
        elif req.use_latest_per_company:
            subset = subset.sort_values("fiscal_year").groupby("ticker", as_index=False).last()

        if subset.empty:
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit=unit,
                title=f"Combined {metric_label}",
                missing_data_note=f"No matching records found. Available: {_available_years_text(df)}.",
                summary_text="No matching rows found in data/key_financials.csv to sum.",
            )

        subset = subset.sort_values(["fiscal_year", "ticker"])
        inputs = [_row_to_input(row, req.metric) for _, row in subset.iterrows()]
        total = float(subset[req.metric].sum())
        total_fmt = format_metric_value(req.metric, total)
        terms = " + ".join(f"{int(i.value):,}" if float(i.value).is_integer() else f"{i.value:,.2f}" for i in inputs)
        formula = f"{terms} = {int(total):,}" if float(total).is_integer() else f"{terms} = {total:,.2f}"
        parts_desc = " + ".join(f"{i.company} FY{i.fiscal_year} ({i.formatted_value})" for i in inputs)
        summary = f"The combined {metric_label.lower()} is {total_fmt} ({parts_desc})."
        chart = (
            ChartData(
                title=f"Component Breakdown — {metric_label} ({unit})",
                unit=meta["short_unit"],
                series=[
                    ChartBarDatum(
                        label=f"{i.company} FY{str(i.fiscal_year)[-2:]}",
                        ticker=i.ticker,
                        fiscal_year=i.fiscal_year,
                        value=i.value,
                        formatted_value=i.formatted_value,
                    )
                    for i in inputs
                ],
            )
            if len(inputs) >= 2
            else None
        )
        return CalculationReceipt(
            status="ok",
            operation=req.operation,
            metric=req.metric,
            metric_label=metric_label,
            unit=unit,
            title=f"Combined {metric_label}",
            source_rows=subset.to_dict(orient="records"),
            inputs=inputs,
            formula=formula,
            result_value=round(total, 2),
            result_formatted=total_fmt,
            summary_text=summary,
            chart_data=chart,
        )

    if req.operation == "difference":
        subset = df[df["ticker"].isin(tickers)].copy()
        if req.fiscal_years:
            subset = subset[subset["fiscal_year"].isin(req.fiscal_years)]
        subset = subset.sort_values(["ticker", "fiscal_year"])
        if len(subset) < 2:
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=metric_label,
                unit=unit,
                title=f"{metric_label} Difference",
                missing_data_note=f"Difference requires at least two matching rows. Available: {_available_years_text(df)}.",
                summary_text="Insufficient matching rows in data/key_financials.csv to compute difference.",
            )
        row_a = subset.iloc[0]
        row_b = subset.iloc[1]
        val_a = float(row_a[req.metric])
        val_b = float(row_b[req.metric])
        diff = val_a - val_b
        diff_fmt = format_metric_value(req.metric, abs(diff))
        signed_fmt = f"{'-' if diff < 0 else ''}{diff_fmt}"
        formula = f"{val_a:,.2f} - {val_b:,.2f}" if req.metric == "eps_usd" else f"{int(val_a):,} - {int(val_b):,}"
        inputs = [_row_to_input(row_a, req.metric), _row_to_input(row_b, req.metric)]
        summary = (
            f"The difference in {metric_label.lower()} between {inputs[0].company} (FY{inputs[0].fiscal_year}: "
            f"{inputs[0].formatted_value}) and {inputs[1].company} (FY{inputs[1].fiscal_year}: "
            f"{inputs[1].formatted_value}) is {signed_fmt}."
        )
        return CalculationReceipt(
            status="ok",
            operation=req.operation,
            metric=req.metric,
            metric_label=metric_label,
            unit=unit,
            title=f"{metric_label} Difference",
            source_rows=[row_a.to_dict(), row_b.to_dict()],
            inputs=inputs,
            formula=formula,
            result_value=round(diff, 2),
            result_formatted=signed_fmt,
            summary_text=summary,
            chart_data=ChartData(
                title=f"{metric_label} ({unit})",
                unit=meta["short_unit"],
                series=[
                    ChartBarDatum(
                        label=f"{i.company} FY{str(i.fiscal_year)[-2:]}",
                        ticker=i.ticker,
                        fiscal_year=i.fiscal_year,
                        value=i.value,
                        formatted_value=i.formatted_value,
                    )
                    for i in inputs
                ],
            ),
        )

    if req.operation == "ratio":
        secondary = req.secondary_metric or "revenue_usd_million"
        sec_meta = METRIC_METADATA[secondary]
        subset = df[df["ticker"].isin(tickers)].copy()
        if req.fiscal_years:
            subset = subset[subset["fiscal_year"].isin(req.fiscal_years)]
        elif req.use_latest_per_company:
            subset = subset.sort_values("fiscal_year").groupby("ticker", as_index=False).last()
        if subset.empty:
            return CalculationReceipt(
                status="insufficient_data",
                operation=req.operation,
                metric=req.metric,
                metric_label=f"{metric_label} / {sec_meta['label']}",
                unit="%",
                title=f"{metric_label} Ratio",
                missing_data_note=f"No matching rows found. Available: {_available_years_text(df)}.",
                summary_text="Insufficient data for ratio calculation.",
            )
        row = subset.sort_values("fiscal_year").iloc[-1]
        num = float(row[req.metric])
        den = float(row[secondary])
        if den == 0:
            return CalculationReceipt(
                status="invalid_request",
                operation=req.operation,
                metric=req.metric,
                metric_label=f"{metric_label} / {sec_meta['label']}",
                unit="%",
                title=f"{metric_label} / {sec_meta['label']}",
                missing_data_note="Division by zero: denominator is 0.",
                summary_text="Cannot compute ratio because denominator value is zero.",
            )
        pct = (num / den) * 100.0
        inputs = [_row_to_input(row, req.metric), _row_to_input(row, secondary)]
        formula = f"({num:,.2f} / {den:,.2f}) * 100"
        return CalculationReceipt(
            status="ok",
            operation=req.operation,
            metric=req.metric,
            metric_label=f"{metric_label} / {sec_meta['label']}",
            unit="%",
            title=f"{row['company']} FY{int(row['fiscal_year'])} {metric_label} / {sec_meta['label']}",
            source_rows=[row.to_dict()],
            inputs=inputs,
            formula=formula,
            result_value=round(pct, 2),
            result_formatted=f"{pct:.2f}%",
            summary_text=(
                f"{row['company']}'s FY{int(row['fiscal_year'])} {metric_label.lower()} to "
                f"{sec_meta['label'].lower()} ratio was {pct:.2f}% "
                f"({format_metric_value(req.metric, num)} / {format_metric_value(secondary, den)})."
            ),
        )

    return CalculationReceipt(
        status="invalid_request",
        operation=req.operation,
        metric=req.metric,
        metric_label=metric_label,
        unit=unit,
        title="Unsupported Calculation",
        missing_data_note="Unsupported operation requested.",
        summary_text="Unsupported calculation operation.",
    )


def detect_metric(query: str) -> Optional[MetricName]:
    q = query.lower()
    if "operating income" in q or "operating profit" in q:
        return "operating_income_usd_million"
    if "net income" in q or "net profit" in q or "earnings" in q:
        return "net_income_usd_million"
    if "eps" in q or "earnings per share" in q:
        return "eps_usd"
    if "revenue" in q or "sales" in q:
        return "revenue_usd_million"
    return None


def parse_calculation_rule_based(query: str, df: pd.DataFrame) -> Optional[CalculationRequest]:
    """Deterministic fallback parser mapping clear financial questions to CalculationRequest."""
    q = query.lower()
    metric = detect_metric(query)
    if metric is None:
        # Check for margin queries
        if "margin" in q:
            metric = "operating_income_usd_million" if "operating" in q else "net_income_usd_million"
            tickers = detect_tickers(query)
            years = detect_years(query)
            return CalculationRequest(
                operation="ratio",
                metric=metric,
                secondary_metric="revenue_usd_million",
                tickers=tickers,  # type: ignore[arg-type]
                fiscal_years=years,
                use_latest_per_company=(not years),
            )
        return None

    tickers = detect_tickers(query)
    years = detect_years(query)

    if any(w in q for w in ("growth", "grow", "growing", "grown", "grew", "increase", "yoy", "change", "decline", "declined")):
        if len(tickers) == 1:
            base_yr = min(years) if len(years) >= 2 else None
            target_yr = max(years) if len(years) >= 2 else None
            return CalculationRequest(
                operation="yoy_growth",
                metric=metric,
                tickers=tickers,  # type: ignore[arg-type]
                fiscal_years=years,
                base_year=base_yr,
                target_year=target_yr,
            )

    if any(w in q for w in ("highest", "largest", "biggest", "most", "top", "rank")):
        return CalculationRequest(
            operation="ranking",
            metric=metric,
            tickers=tickers,  # type: ignore[arg-type]
            fiscal_years=years,
            use_latest_per_company=("latest" in q and not years),
            ascending=False,
        )

    if any(w in q for w in ("lowest", "smallest", "least")):
        return CalculationRequest(
            operation="ranking",
            metric=metric,
            tickers=tickers,  # type: ignore[arg-type]
            fiscal_years=years,
            use_latest_per_company=("latest" in q and not years),
            ascending=True,
        )

    if any(w in q for w in ("combined", "total", "sum")):
        return CalculationRequest(
            operation="sum",
            metric=metric,
            tickers=tickers,  # type: ignore[arg-type]
            fiscal_years=years,
            use_latest_per_company=("latest" in q and not years),
        )

    if any(w in q for w in ("difference", "gap", "more than", "less than")):
        return CalculationRequest(
            operation="difference",
            metric=metric,
            tickers=tickers,  # type: ignore[arg-type]
            fiscal_years=years,
        )

    if "compare" in q or "versus" in q or " vs " in q or len(tickers) >= 2:
        return CalculationRequest(
            operation="compare",
            metric=metric,
            tickers=tickers,  # type: ignore[arg-type]
            fiscal_years=years,
            use_latest_per_company=("latest" in q or not years),
        )

    return CalculationRequest(
        operation="lookup",
        metric=metric,
        tickers=tickers,  # type: ignore[arg-type]
        fiscal_years=years,
        use_latest_per_company=("latest" in q or not years),
    )
