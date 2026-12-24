---
description: Grafana k6 performance test standards — tagged requests, SLO thresholds, realistic pacing, SharedArray data, and no hardcoded secrets.
applyTo:
  - "perf/**/*.js"
  - "perf/**/*.ts"
  - "**/*.k6.js"
  - "**/*.k6.ts"
---

# Grafana k6 Performance Testing Rules

- Every k6 script MUST define explicit `thresholds` (per-endpoint `p(95)`/`p(99)` and `http_req_failed`) so CI fails deterministically on regressions.
- Tag every HTTP request with a low-cardinality `name` tag (`{ tags: { name: 'GET /items/:id' } }`) — never embed dynamic IDs in metric names or tags (prevents cardinality explosion in Grafana/Prometheus).
- Always pair requests with `check()` assertions verifying status code and business outcome.
- Load large CSV/JSON test datasets using `SharedArray` so data is shared across VUs instead of duplicated in memory.
- Read URLs and credentials from `__ENV` — never hardcode tokens, passwords, or production URLs.
- Validate scripts with a 1-VU smoke run (`k6 run --vus 1 --iterations 1`) before launching load ramps.
