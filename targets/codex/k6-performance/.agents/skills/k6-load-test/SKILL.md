---
name: k6-load-test
description: Design and implement a Grafana k6 performance test script with SLO thresholds, tagged endpoints, and workload stages.
user-invocable: true
disable-model-invocation: true
argument-hint: "[target] [testType]"
---

# Create Grafana k6 Load Test

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `target`: Target endpoint(s), OpenAPI spec, or user journey
- `testType`: load, stress, spike, soak, or capacity (default: load)

## Execution

Delegate this task to the `k6-performance-engineer` agent (`k6_performance_engineer` in Codex). If that agent is not available in your tool, execute the steps below directly.

Load `k6-performance-testing`, model the workload for `target` (`testType`), write the k6 script under `perf/scenarios/`, and verify it with a 1-VU smoke run.
