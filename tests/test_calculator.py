"""Tests for validated Pandas financial calculator (zero eval)."""

from __future__ import annotations

import pandas as pd
import pytest

from backend.calculator import (
    CalculationRequest,
    execute_calculation,
    load_financials_df,
    parse_calculation_rule_based,
)


@pytest.fixture(scope="module")
def df() -> pd.DataFrame:
    return load_financials_df()


def test_nvidia_yoy_revenue_growth(df: pd.DataFrame):
    req = CalculationRequest(
        operation="yoy_growth",
        metric="revenue_usd_million",
        tickers=["NVDA"],
        base_year=2023,
        target_year=2024,
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "ok"
    assert receipt.result_value == pytest.approx(125.85, abs=0.01)
    assert "+125.85%" in receipt.result_formatted
    assert len(receipt.inputs) == 2
    assert receipt.chart_data is not None
    assert len(receipt.chart_data.series) == 2


def test_apple_microsoft_2023_comparison(df: pd.DataFrame):
    req = CalculationRequest(
        operation="compare",
        metric="revenue_usd_million",
        tickers=["AAPL", "MSFT"],
        fiscal_years=[2023],
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "ok"
    assert "383,285" in receipt.summary_text
    assert "211,915" in receipt.summary_text
    assert receipt.chart_data is not None
    assert len(receipt.chart_data.series) == 2


def test_combined_sum_2022_revenue(df: pd.DataFrame):
    req = CalculationRequest(
        operation="sum",
        metric="revenue_usd_million",
        tickers=["AAPL", "MSFT"],
        fiscal_years=[2022],
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "ok"
    assert receipt.result_value == 592598.0
    assert "$592,598 million" in receipt.result_formatted


def test_difference_operating_income(df: pd.DataFrame):
    req = CalculationRequest(
        operation="difference",
        metric="operating_income_usd_million",
        tickers=["AAPL", "MSFT"],
        fiscal_years=[2023],
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "ok"
    assert receipt.result_value == 114301.0 - 88523.0


def test_ranking_highest_operating_income_2022(df: pd.DataFrame):
    req = CalculationRequest(
        operation="ranking",
        metric="operating_income_usd_million",
        fiscal_years=[2022],
        ascending=False,
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "ok"
    assert receipt.result_formatted.startswith("Apple:")


def test_ratio_net_margin_nvda_2024(df: pd.DataFrame):
    req = CalculationRequest(
        operation="ratio",
        metric="net_income_usd_million",
        secondary_metric="revenue_usd_million",
        tickers=["NVDA"],
        fiscal_years=[2024],
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "ok"
    expected = round((29760.0 / 60922.0) * 100.0, 2)
    assert receipt.result_value == expected


def test_division_by_zero_handled_gracefully():
    bad_df = pd.DataFrame(
        [
            {
                "company": "NVIDIA",
                "ticker": "NVDA",
                "fiscal_year": 2023,
                "revenue_usd_million": 0,
                "net_income_usd_million": 0,
                "operating_income_usd_million": 0,
                "eps_usd": 0.0,
            },
            {
                "company": "NVIDIA",
                "ticker": "NVDA",
                "fiscal_year": 2024,
                "revenue_usd_million": 60922,
                "net_income_usd_million": 29760,
                "operating_income_usd_million": 32972,
                "eps_usd": 11.93,
            },
        ]
    )
    req = CalculationRequest(
        operation="yoy_growth",
        metric="revenue_usd_million",
        tickers=["NVDA"],
        base_year=2023,
        target_year=2024,
    )
    receipt = execute_calculation(bad_df, req)
    assert receipt.status == "invalid_request"
    assert "Division by zero" in (receipt.missing_data_note or "")


def test_missing_fiscal_year_returns_insufficient_data(df: pd.DataFrame):
    req = CalculationRequest(
        operation="lookup",
        metric="revenue_usd_million",
        tickers=["AAPL"],
        fiscal_years=[2024],
    )
    receipt = execute_calculation(df, req)
    assert receipt.status == "insufficient_data"
    assert receipt.missing_data_note is not None


def test_invalid_schema_rejects_arbitrary_ticker_or_operation():
    with pytest.raises(Exception):
        CalculationRequest(
            operation="exec_shell",  # type: ignore[arg-type]
            metric="revenue_usd_million",
            tickers=["NVDA"],
        )
    with pytest.raises(Exception):
        CalculationRequest(
            operation="lookup",
            metric="revenue_usd_million",
            tickers=["__import__('os')"],  # type: ignore[list-item]
        )


def test_rule_based_parser_handles_growth_and_comparison(df: pd.DataFrame):
    req1 = parse_calculation_rule_based(
        "How much did NVIDIA's revenue grow between FY2023 and FY2024?", df
    )
    assert req1 is not None
    assert req1.operation == "yoy_growth"
    assert req1.tickers == ["NVDA"]
    assert req1.base_year == 2023
    assert req1.target_year == 2024

    req2 = parse_calculation_rule_based(
        "Compare Apple and Microsoft's FY2023 revenue.", df
    )
    assert req2 is not None
    assert req2.operation == "compare"
    assert set(req2.tickers) == {"AAPL", "MSFT"}
    assert req2.fiscal_years == [2023]
