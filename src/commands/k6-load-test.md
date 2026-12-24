---
name: k6-load-test
title: Create Grafana k6 Load Test
description: "Design and implement a Grafana k6 performance test script with SLO thresholds, tagged endpoints, and workload stages."
agent: k6-performance-engineer
mcp: [k6]
inputs:
  target: "Target endpoint(s), OpenAPI spec, or user journey"
  testType: "load, stress, spike, soak, or capacity (default: load)"
---

Load `k6-performance-testing`, model the workload for `target` (`testType`), write the k6 script under `perf/scenarios/`, and verify it with a 1-VU smoke run.
