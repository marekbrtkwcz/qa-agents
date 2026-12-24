---
name: k6-performance-testing
description: "Designs, bootstraps, writes, validates, and analyzes Grafana k6 performance and load tests in TypeScript or JavaScript: workload modeling, SLO-backed per-endpoint thresholds, load/stress/spike/soak/capacity scenarios, OpenAPI-to-k6 authoring, built-in Web Dashboard HTML reports, Grafana/CI metric export, and percentile-based (p50/p95/p99) bottleneck analysis. Use when setting up k6 or testing latency, throughput, concurrency, or performance regressions."
argument-hint: "Target system/OpenAPI spec, test type (load, stress, spike, soak, capacity), expected traffic/concurrency, and SLOs"
user-invocable: true
---

# Grafana k6 Performance & Load Testing

Use this skill to bootstrap, design, implement, and analyze **Grafana k6** performance tests (TypeScript-first with `@types/k6`, or JS) that produce actionable numbers tied to real SLOs.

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

See `./resources/k6-project-setup.md` for copy-ready TypeScript bootstrap templates (`@types/k6`, `perf/config/env.ts`, `perf/lib/http.ts`, `perf/scenarios/smoke.k6.ts`, and `package.json` scripts).

```text
perf/
  config/         # Environment URLs, shared SLO thresholds
  data/           # Parameterized test data (SharedArray)
  lib/            # Auth helpers, tagged HTTP request wrappers, custom metrics
  scenarios/      # Runnable k6 scripts (*.k6.ts or *.k6.js)
  reports/        # Exported HTML / JSON summaries (gitignored)
```

## Workflow

1. **Clarify Question & Environment:** Record target URL, environment sizing vs production, DB volume, cache state, and SLOs. Never run destructive stress/spike tests against production without explicit written approval.
2. **Bootstrap `perf/` (if missing):** Follow `./resources/k6-project-setup.md` to install `@types/k6` and scaffold `perf/` + npm scripts.
3. **Author Modular k6 Script:** Use TypeScript patterns from `./resources/k6-script-patterns.md`:
   - `SharedArray` for large datasets (loaded once in memory)
   - Tagged requests + `check()` assertions + per-endpoint `thresholds`
   - Realistic `sleep()` think time (unless using open-model `arrival-rate` executors)
   - Env vars (`__ENV.BASE_URL`, `__ENV.API_TOKEN`) — never hardcoded secrets
4. **Validate Before Full Run:** Execute a 1-VU smoke check (`k6 run --vus 1 --iterations 1 perf/scenarios/<name>.k6.ts`) to confirm auth, payloads, and checks pass before ramping load.
5. **Execute & Export Reports:**
   - **Zero-setup HTML report (headless/CI-safe):** `K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PORT=-1 K6_WEB_DASHBOARD_EXPORT=perf/reports/report.html k6 run perf/scenarios/<name>.k6.ts` (for runs < 30s, also set `K6_WEB_DASHBOARD_PERIOD=1s`).
   - **CI JSON / Prometheus / InfluxDB:** `--summary-export=perf/reports/summary.json`, `handleSummary()`, or `--out experimental-prometheus-rw`.
6. **Analyze Results:** Report p50/p95/p99, error rate, throughput, and failure shapes (knee, sawtooth, drift) using `./resources/perf-report-template.md`.
