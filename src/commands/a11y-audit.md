---
name: a11y-audit
title: Accessibility Audit (WCAG 2.2)
description: "Audit a live webpage or UI component against WCAG 2.2 guidelines using Playwright MCP and report prioritized accessibility defects."
mcp: [playwright]
inputs:
  url: "Target URL or page/component to audit"
---

Load the `auditing-accessibility` skill and audit `url` (using Playwright MCP to inspect the live DOM, accessibility tree, keyboard navigation, focus states, labels, landmarks, and contrast). Deliver a prioritized report with concrete HTML/ARIA remediation steps.
