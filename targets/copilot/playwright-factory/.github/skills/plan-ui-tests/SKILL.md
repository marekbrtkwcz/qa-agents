---
name: plan-ui-tests
description: Validate a UI flow against the live application using Playwright MCP and generate an automation-ready UI scenario plan.
user-invocable: true
disable-model-invocation: true
argument-hint: "[flow]"
---

# Plan UI Tests with Playwright MCP

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `flow`: Target page, component, or user flow to plan

## Execution

Delegate this task to the `ui-test-planner` agent (`ui_test_planner` in Codex). If that agent is not available in your tool, execute the steps below directly.

Inspect existing UI coverage and validate the requested flow in the live browser via Playwright MCP, then save the scenario plan to `docs/scenarios/ui/`.
