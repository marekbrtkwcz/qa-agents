# `qa-agents` Architecture & Design

## Overview

`qa-agents` is a standalone, single-source toolkit of **skills**, **custom agents**, **commands**, **rules**, **orchestration packs**, and **MCP server configurations** for test automation engineers.

All content is authored once in host-neutral Markdown and YAML under `src/` and compiled by pure **TypeScript ESM** scripts (`scripts/`) into native layouts for **6 AI coding agents**:

- **GitHub Copilot**
- **Claude Code**
- **OpenAI Codex**
- **Google Antigravity**
- **Mistral Vibe CLI**
- **OpenCode**

## Design Principles

1. **Single Source of Truth (`src/`):** No copy-pasted prompts per tool. Tool-specific formats (`.agent.md`, `.toml`, `.instructions.md`, `plugin.json`, `marketplace.json`) are generated deterministically by `scripts/build.ts`.
2. **Host-Neutral & Model-Agnostic:** Agents declare abstract `capabilities` (`read`, `search`, `edit`, `execute`, `web`, `agent`, `todo`) and `mcp` servers (`playwright`, `k6`), never IDE-specific tool names or hardcoded model versions.
3. **Progressive Disclosure:** Core rules stay lean; detailed checklists, templates, and reference guides live in `SKILL.md` + `resources/` so agents load them only when needed.
4. **Pure TypeScript ESM Tooling:** All build, validation, and installation scripts use `"type": "module"` and run natively on Node.js (`>=26`) with strict type-checking (`tsc --noEmit`), Biome formatting/linting (`biome check .`), and zero CommonJS.
5. **Local-First Distribution:** Install into any project or globally (`~/`) using `npm link` (`qa-agents install ...`) without publishing to the npm registry, alongside native plugin marketplaces for Claude Code, GitHub Copilot, and OpenAI Codex.

## Build & Distribution Flow

```mermaid
flowchart LR
    subgraph Source["Single Source (src/ + bundles.yaml)"]
        SK["src/skills/"]
        CM["src/commands/"]
        AG["src/agents/"]
        RU["src/rules/"]
        PK["src/packs/"]
        MC["src/mcp/"]
    end

    Source --> V["npm run validate"]
    V --> B["npm run build"]

    B --> P["plugins/<bundle>/"]
    B --> T["targets/<tool>/<bundle>/"]
    B --> R["rules/<tool>/"]
    B --> M["Marketplace manifests"]
    B --> C["catalog/*.md + README.md"]

    T --> I["qa-agents install"]
    I --> U["Target Project or Global ~/"]
```

## Modular Bundles (`bundles.yaml`)

| Bundle | Scope | Purpose |
| --- | --- | --- |
| `playwright-factory` | Core | Opinionated Playwright + TypeScript project bootstrap, architecture rules, and 4-stage test factory (`Planner → Simple Green Writer → Architectural Refactor → Code Review`, repeating review after Critical findings and marking known application defects with `test.fail()`) across API, UI, and E2E layers + Playwright MCP. |
| `qa-automation` | Core | Curated QA automation skills & commands: `unslop-tests`, `stabilizing-flaky-tests`, `diagnosing-test-failures`, `testing-api-contracts`, `mocking-network-and-time`, `automating-ci-test-pipelines`, `designing-functional-tests`, `reporting-bugs`, `auditing-accessibility`. |
| `k6-performance` | Optional | Grafana k6 workload modeling, SLO thresholds, load/stress/spike/soak scenarios, OpenAPI-to-k6 scripts, percentile analysis, rules, and optional k6 MCP config. |
| `security-testing` | Optional | Tester-scoped Web & API security testing: mandatory authorization gate, role-by-endpoint authz matrix, IDOR/access control checks, OWASP Top 10 / API Security Top 10, and Playwright negative security test patterns. |

## Target Tool Layouts

| Artifact | GitHub Copilot | Claude Code | OpenAI Codex | Google Antigravity | Mistral Vibe CLI | OpenCode |
| --- | --- | --- | --- | --- | --- | --- |
| **Skills** | `.github/skills/<name>/` | `.claude/skills/<name>/` | `.agents/skills/<name>/` | `.agents/skills/<name>/` | `.vibe/skills/<name>/` | `.opencode/skills/<name>/` |
| **Commands** | User-invoked skill | User-invoked skill (`/name`) | User-invoked skill (`$name` + `openai.yaml`) | User-invoked skill | User-invoked skill (`user-invocable: true`) | `.opencode/commands/<name>.md` |
| **Agents** | `.github/agents/<name>.agent.md` | `.claude/agents/<name>.md` | `.codex/agents/<name>.toml` | Plugin + skill prompt | `.vibe/agents/<name>.toml` + `.vibe/prompts/<name>.md` | `.opencode/agents/<name>.md` |
| **Rules** | `.github/instructions/<slug>.instructions.md` | `.claude/rules/<slug>.md` | `.agents/rules/<slug>.md` + `AGENTS.md` | `.agents/rules/<slug>.md` + `AGENTS.md` | `.vibe/rules/<slug>.md` + `AGENTS.md` | `.opencode/rules/<slug>.md` + `AGENTS.md` |
| **MCP Config** | Printed hint | `.mcp.json` | Printed `codex mcp add` command | `mcp_config.json` | `config.toml` snippet | `opencode.jsonc` snippet |

## Plugin Layout

`plugins/<bundle>/` is one directory that several hosts load, each reading its own files:

| Host | Agents | MCP servers |
| --- | --- | --- |
| Claude Code | `agents/*.md` | `.mcp.json` |
| GitHub Copilot | `com.github.copilot/agents/*.agent.md` | `mcp.json` |
| OpenAI Codex | Not supported in plugins; copy `codex/agents/*.toml` to `.codex/agents/` | `mcp.json` |
| Google Antigravity | `agents/*.md` | `mcp.json` or `mcp_config.json` |

Claude Code plugins cannot ship rules. Use `qa-agents install` when you want the rules there.

Read-only agents are enforced by tool lists or permissions in every host except Codex. A Codex agent file cannot set its own sandbox, so there the limit is an instruction only.

## Local CLI Installer

Link once inside the `qa-agents` repository:

```bash
npm link
```

Then use from any project directory:

```bash
# List available bundles and target tools
qa-agents list

# Check local prerequisites (Node.js >= 26, npx, optional k6 >= 1.7.0)
qa-agents doctor

# Inspect what is installed in the current project (or --global) and detect hand-edited/missing files
qa-agents status

# Install selected bundles for chosen tools into the current project
qa-agents install --tools claude,opencode,vibe --bundles playwright-factory,k6-performance

# Preview changes without writing files
qa-agents install --tools all --bundles all --dry-run

# Install globally into home directories (~/.claude, ~/.vibe, ~/.config/opencode, ...)
qa-agents install --global --tools antigravity,codex --bundles playwright-factory,qa-automation

# Uninstall selected bundles or tools cleanly (restores managed AGENTS.md and MCP entries)
qa-agents uninstall --tools vibe --bundles k6-performance
```

The installer (`scripts/lib/installer.ts`) computes the full set of files for everything installed so far plus the new selection, compares it with the disk and with `.qa-agents/manifest.json`, and only then writes. `install` and `uninstall` are the same operation with a different selection. The manifest stores hashes of installed files, so files changed by hand are kept unless `--force` is given. In `AGENTS.md` only the delimited section (`<!-- qa-agents:start --> ... <!-- qa-agents:end -->`) is managed, and MCP servers are merged into existing JSON without replacing the user's own. When `k6-performance` is installed, the installer checks offline that `k6` is on `PATH` and at version `>= 1.7.0` (the first release that auto-downloads `k6 x mcp`).
