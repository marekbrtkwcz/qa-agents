---
name: k6-analyze-results
description: Interpret k6 summary output or JSON metrics using p50/p95/p99 percentiles, error rates, and bottleneck shapes.
user-invocable: true
disable-model-invocation: true
argument-hint: "[results]"
---

# Analyze Grafana k6 Results

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `results`: Path to k6 summary JSON or pasted k6 output

## Execution

Delegate this task to the `k6-performance-engineer` agent (`k6_performance_engineer` in Codex). If that agent is not available in your tool, execute the steps below directly.

Load `k6-performance-testing` and `resources/perf-report-template.md`. Analyze `results` without editing production code and produce a clear percentile-based performance report with bottlenecks and next actions.
