---
name: k6-performance-testing
description: "Designs, writes, validates, and analyzes Grafana k6 performance and load tests: workload modeling, SLO-backed per-endpoint thresholds, load/stress/spike/soak/capacity scenarios, OpenAPI-to-k6 authoring, Grafana/CI metric export, and percentile-based (p50/p95/p99) bottleneck analysis. Use when testing latency, throughput, concurrency, or performance regressions with k6."
argument-hint: "Target system/OpenAPI spec, test type (load, stress, spike, soak, capacity), expected traffic/concurrency, and SLOs"
user-invocable: true
---

# Grafana k6 Performance & Load Testing

Use this skill to design, implement, and analyze **Grafana k6** performance tests that produce actionable numbers tied to real SLOs.

## Core Principles

- **Model the workload before writing code.** Derive endpoint mix, arrival rate / concurrency, think time, and hot-vs-cold data distribution from real traffic or explicitly state assumptions.
- **Percentiles, never averages.** Evaluate `p(50)`, `p(95)`, `p(99)`, and error rates (`http_req_failed`), never mean latency alone.
- **Per-endpoint SLO thresholds.** Always tag requests (`{ tags: { name: 'POST /orders' } }`) and enforce per-endpoint thresholds plus an error-rate threshold and at least one business-outcome custom metric.
- **One test, one question.** Pick exactly one shape per run:

| Question | Test Type | k6 Executor |
| --- | --- | --- |
| Fast enough under normal load? | Load | `ramping-vus` / `constant-arrival-rate` |
| Where does it break? | Stress | `ramping-arrival-rate` stepping upward |
| Survives a sudden traffic burst? | Spike | `ramping-vus` sharp step up & down |
| Degrades over hours (leaks)? | Soak / Endurance | `constant-vus` for 2–24h |
| What is our max SLO-compliant RPS? | Capacity | `ramping-arrival-rate` with `abortOnFail` |

## Recommended k6 Project Structure

```text
perf/
  config/         # Environment URLs, shared SLO thresholds
  data/           # Parameterized test data (SharedArray)
  lib/            # Auth helpers, tagged HTTP request wrappers, custom metrics
  scenarios/      # Runnable k6 scripts (*.k6.js or *.k6.ts)
  reports/        # Exported JSON / HTML summaries (gitignored)
```

## Workflow

1. **Clarify Question & Environment:** Record target URL, environment sizing vs production, DB volume, cache state, and SLOs. Never run destructive stress/spike tests against production without explicit written approval.
2. **Author Modular k6 Script:** Use patterns from `./resources/k6-script-patterns.md`:
   - `SharedArray` for large datasets (loaded once in memory)
   - Tagged requests + `check()` assertions + `thresholds`
   - Realistic `sleep()` think time (unless using open-model `arrival-rate` executors)
   - Env vars (`__ENV.BASE_URL`, `__ENV.API_TOKEN`) — never hardcoded secrets
3. **Validate Before Full Run:** Execute a 1-VU smoke check (`k6 run --vus 1 --iterations 1 ...`) to confirm auth, payloads, and checks pass before ramping load.
4. **Execute & Export Metrics:** Support CI exit codes via thresholds and optional Grafana export (`--out experimental-prometheus-rw` or `--out influxdb=...` or `--summary-export=perf/reports/summary.json`).
5. **Analyze Results:** Report p50/p95/p99, error rate, throughput, and failure shapes (knee, sawtooth, drift) using `./resources/perf-report-template.md`.
