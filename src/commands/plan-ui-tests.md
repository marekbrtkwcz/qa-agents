---
name: plan-ui-tests
title: Plan UI Tests with Playwright MCP
description: "Validate a UI flow against the live application using Playwright MCP and generate an automation-ready UI scenario plan."
agent: ui-test-planner
mcp: [playwright]
inputs:
  flow: "Target page, component, or user flow to plan"
---

Inspect existing UI coverage and validate the requested flow in the live browser via Playwright MCP, then save the scenario plan to `docs/scenarios/ui/`.
