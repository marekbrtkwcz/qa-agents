# Performance Test Report Template

## 1. Objective & Test Shape
- **Question answered:** (Load / Stress / Spike / Soak / Regression)
- **Target environment:** (URL, instance sizing vs production, DB row volume, cache state)
- **Workload:** (VUs / target RPS, duration, warmup excluded, endpoint mix)

## 2. Summary Metrics (Percentiles)

| Endpoint Tag | Req/s | p50 | p95 | p99 | Error Rate | SLO Target | Status |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /...` | | | | | | | PASS / FAIL |

## 3. Observed Patterns & Bottlenecks
- **Curve shape:** Steady / Knee (capacity limit) / Sawtooth (GC or cache expiry) / Drift (memory/connection leak)
- **Root cause hypothesis:** Correlate client latency with server CPU, memory, DB queries, or queue depth.

## 4. Verdict & Next Actions
- **Release impact:** PASS / FAIL / CONDITIONAL
- **Recommended actions:** Concrete tuning or follow-up tests.
