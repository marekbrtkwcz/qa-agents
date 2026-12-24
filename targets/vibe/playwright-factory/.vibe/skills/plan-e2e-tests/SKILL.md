---
name: plan-e2e-tests
description: Plan an API+UI hybrid end-to-end test scenario validated against OpenAPI, API coverage, and live UI via Playwright MCP.
user-invocable: true
disable-model-invocation: true
argument-hint: "[scenario]"
---

# Plan Hybrid E2E Tests

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `scenario`: End-to-end business scenario description

## Execution

Delegate this task to the `e2e-test-planner` agent (`e2e_test_planner` in Codex). If that agent is not available in your tool, execute the steps below directly.

Verify API coverage and architecture, validate the UI business action via Playwright MCP, and generate an automation-ready E2E scenario plan in `docs/scenarios/e2e/`.
