"use client";

import React from "react";
import type { CalculationReceipt } from "@/lib/types";

export function CalculationReceiptCard({ receipt }: { receipt: CalculationReceipt }) {
  if (receipt.status !== "ok") {
    return (
      <div className="receipt-box">
        <div className="receipt-header">
          <h3 className="receipt-title">{receipt.title}</h3>
          <span className="receipt-source-tag" style={{ color: "var(--oxblood)" }}>
            {receipt.status.toUpperCase()} · {receipt.source_file}
          </span>
        </div>
        <p style={{ margin: "0.75rem 0 0", fontSize: "0.94rem", color: "var(--ink-muted)" }}>
          {receipt.missing_data_note || receipt.summary_text}
        </p>
      </div>
    );
  }

  const maxChartValue = receipt.chart_data
    ? Math.max(...receipt.chart_data.series.map((d) => Math.abs(d.value)), 1)
    : 1;

  return (
    <div className="receipt-box">
      <div className="receipt-header">
        <h3 className="receipt-title">{receipt.title}</h3>
        <span className="receipt-source-tag">Source: {receipt.source_file}</span>
      </div>

      <div className="receipt-table-wrap">
        <table className="editorial-table">
          <caption>Underlying Input Rows ({receipt.unit})</caption>
          <thead>
            <tr>
              <th scope="col">Company</th>
              <th scope="col">Ticker</th>
              <th scope="col">Fiscal Year</th>
              <th scope="col">Metric</th>
              <th scope="col" className="num">
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            {receipt.inputs.map((inp, i) => (
              <tr key={`${inp.ticker}-${inp.fiscal_year}-${inp.metric_label}-${i}`}>
                <th scope="row" style={{ fontWeight: 600 }}>
                  {inp.company}
                </th>
                <td className="tabular">{inp.ticker}</td>
                <td className="tabular">FY{inp.fiscal_year}</td>
                <td>{inp.metric_label}</td>
                <td className="num">{inp.formatted_value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="receipt-formula-band">
        <div>
          <span className="formula-label">
            Operation: {receipt.operation.replace("_", " ")} · Deterministic Pandas Worksheet
          </span>
          <code className="formula-expr">{receipt.formula}</code>
        </div>
        <div className="formula-result" aria-label="Calculated result">
          {receipt.result_formatted}
        </div>
      </div>

      {receipt.chart_data && receipt.chart_data.series.length >= 2 && (
        <figure className="chart-figure">
          <figcaption className="chart-caption">
            {receipt.chart_data.title} — Plotted directly from CSV rows
          </figcaption>
          <div role="img" aria-label={receipt.chart_data.title}>
            {receipt.chart_data.series.map((bar, idx) => {
              const pct = Math.max(4, Math.round((Math.abs(bar.value) / maxChartValue) * 100));
              const isLatest = idx === receipt.chart_data!.series.length - 1;
              return (
                <div key={`${bar.ticker}-${bar.fiscal_year}`} className="bar-row">
                  <span className="bar-label">{bar.label}</span>
                  <div className="bar-track" aria-hidden="true">
                    <div
                      className={`bar-fill ${isLatest ? "is-accent" : ""}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="bar-value">{bar.formatted_value}</span>
                </div>
              );
            })}
          </div>
        </figure>
      )}
    </div>
  );
}
