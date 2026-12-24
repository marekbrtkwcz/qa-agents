---
name: init-playwright-project
title: Initialize Playwright + TypeScript Project
description: "Scaffold a new Playwright + TypeScript project with layered src/{api,ui,fixtures}, tsconfig path aliases, npm scripts, APIRequest, split+merged fixtures, and .env templates."
inputs:
  projectDir: "Target directory (defaults to current workspace)"
---

Load and follow the `setup-playwright-project` skill step-by-step in order without skipping any step. Verify with `npx tsc --noEmit` and `npm run test:list`.
