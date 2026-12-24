---
name: k6-analyze-results
title: Analyze Grafana k6 Results
description: "Interpret k6 summary output or JSON metrics using p50/p95/p99 percentiles, error rates, and bottleneck shapes."
agent: k6-performance-engineer
inputs:
  results: "Path to k6 summary JSON or pasted k6 output"
---

Load `k6-performance-testing` and `resources/perf-report-template.md`. Analyze `results` without editing production code and produce a clear percentile-based performance report with bottlenecks and next actions.
