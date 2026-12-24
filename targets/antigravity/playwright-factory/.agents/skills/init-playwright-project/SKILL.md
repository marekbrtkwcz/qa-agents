---
name: init-playwright-project
description: Scaffold a new Playwright + TypeScript project with layered src/{api,ui,fixtures}, tsconfig path aliases, npm scripts, APIRequest, split+merged fixtures, and .env templates.
user-invocable: true
disable-model-invocation: true
argument-hint: "[projectDir]"
---

# Initialize Playwright + TypeScript Project

## Inputs

Extract these from the user message or conversation. Ask for any required inputs that are missing.

- `projectDir`: Target directory (defaults to current workspace)

Load and follow the `setup-playwright-project` skill step-by-step in order without skipping any step. Verify with `npx tsc --noEmit` and `npm run test:list`.
