---
name: plan-e2e-tests
title: Plan Hybrid E2E Tests
description: "Plan an API+UI hybrid end-to-end test scenario validated against OpenAPI, API coverage, and live UI via Playwright MCP."
agent: e2e-test-planner
mcp: [playwright]
inputs:
  scenario: "End-to-end business scenario description"
---

Verify API coverage and architecture, validate the UI business action via Playwright MCP, and generate an automation-ready E2E scenario plan in `docs/scenarios/e2e/`.
