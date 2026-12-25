# `qa-agents`

A standalone, single-source **test automation toolkit** for AI coding agents — written once in `src/` and built into native configurations for **6 AI coding tools**:

- **GitHub Copilot**
- **Claude Code**
- **OpenAI Codex**
- **Google Antigravity**
- **Mistral Vibe CLI**
- **OpenCode**

Built with pure **TypeScript ESM** (`"type": "module"`, Node.js `>=26`, zero CommonJS) and distributed locally via `npm link` (`qa-agents install`) without publishing to npm, alongside native plugin marketplaces for Claude Code, GitHub Copilot, and OpenAI Codex.

---

## Bundles

<!-- START_BUNDLES -->

| Bundle | Description | Skills | Commands | Agents | Rules |
| --- | --- | :---: | :---: | :---: | :---: |
| 🎭 **[`playwright-factory`](plugins/playwright-factory/README.md)** | Opinionated Playwright + TypeScript test automation factory (project bootstrap, architecture rules, and 4-stage Planner -> Writer -> Refactor -> Review pipeline across API, UI, and E2E). | 2 | 5 | 12 | 4 |
| 🤖 **[`qa-automation`](plugins/qa-automation/README.md)** | Curated QA automation craft — test unslopping, flaky test stabilization, failure diagnosis, API contract testing, network/time mocking, CI pipelines, functional test design, bug reporting, and accessibility auditing. | 9 | 5 | 0 | 0 |
| 📈 **[`k6-performance`](plugins/k6-performance/README.md)** | Optional performance and load testing with Grafana k6 — workload modeling, SLO thresholds, load/stress/spike/soak scenarios, OpenAPI-to-k6 authoring, and percentile-based analysis. | 1 | 2 | 1 | 1 |
| 🔐 **[`security-testing`](plugins/security-testing/README.md)** | Optional tester-scoped Web and API security testing — authorization gate, role-by-endpoint authz matrix, IDOR/access control checks, OWASP Top 10 & API Security Top 10, and Playwright negative security checks. | 1 | 2 | 1 | 1 |

<!-- END_BUNDLES -->

Browse the generated catalogs:
- [Skills Catalog](catalog/skills.md)
- [Commands Catalog](catalog/commands.md)
- [Agents Catalog](catalog/agents.md)
- [Rules Catalog](catalog/rules.md)
- [Architecture & Design](docs/architecture.md)

---

## Quick Start (Local CLI — No npm Publish Needed)

Install dependencies and link the CLI once inside this repository:

```bash
npm install
npm link
```

Now run `qa-agents` from **any** project directory on your machine:

```bash
# List available bundles and supported tools
qa-agents list

# Install Playwright Factory + QA Automation for Claude Code, OpenCode, and Mistral Vibe
qa-agents install --tools claude,opencode,vibe --bundles playwright-factory,qa-automation

# Add optional Grafana k6 performance & Security testing bundles
qa-agents install --tools antigravity,codex,copilot --bundles k6-performance,security-testing

# Preview writes without touching disk
qa-agents install --tools all --bundles all --dry-run

# Install globally into your home config directories (~/.claude, ~/.vibe, ~/.config/opencode, ...)
qa-agents install --global --tools claude,codex,antigravity,vibe,opencode --bundles all
```

You can also run without `npm link`:

```bash
node /path/to/qa-agents/scripts/install.ts install --tools claude --bundles playwright-factory
```

### Updating and uninstalling

Installing again **adds** to what is already there and updates it. To remove everything, or only part of it:

```bash
qa-agents uninstall
qa-agents uninstall --tools codex --bundles k6-performance
qa-agents uninstall --global
```

The installer records what it wrote in `.qa-agents/manifest.json` and leaves your own content alone:

- **`AGENTS.md`:** only the section between `<!-- qa-agents:start -->` and `<!-- qa-agents:end -->` is managed.
- **MCP config** (`.mcp.json`, `.agents/mcp_config.json`): servers are merged in, and your own servers are never replaced. For the other tools, the installer prints the step to do by hand.
- **Files you changed by hand** are kept and reported. Use `--force` to overwrite or delete them.

Unknown or misspelled options stop the command before anything is written.

---

## Claude Code Plugins (From GitHub)

In Claude Code you can install a bundle as a plugin, without cloning this repository:

```text
/plugin marketplace add marekbrtkwcz/qa-agents
/plugin install playwright-factory@qa-agents
```

Commands then carry the plugin name, for example `/playwright-factory:init-playwright-project`.

Claude Code plugins cannot contain rules. To get the files from `rules/` as well, install the bundle with the CLI above. Use one method per project, so that commands and agents do not appear twice.

---

## New Playwright Project

`/init-playwright-project` creates a complete Playwright + TypeScript project:

- 🧪 **Four test projects:** `unit` (no browser), `api`, `ui`, and `e2e`.
- 🌐 **Chromium only:** the one browser for tests and for the agents' live UI inspection.
- 🧹 **[Biome](https://biomejs.dev):** formatting and linting in one tool.
- 📋 **API request log:** attached to the report when a test fails, with passwords, tokens, and keys hidden. Playwright's own traces are not redacted, so use test accounts.
- ⬆️ **Latest versions:** the setup ends with `npm run deps:update`, which updates all packages and installs the browsers.

Everyday commands in the new project:

```bash
npm run test:unit    # Fast tests without a browser
npm run test:all     # All four projects
npm run lint         # Biome check
npm run format       # Biome fixes
npm run deps:update  # Latest packages and browsers
```

Fill in `UI_URL`, `API_URL`, and `OPENAPI_SPEC` in `.env` before running the API, UI, or E2E tests.

---

## Playwright 4-Stage Test Factory

The `playwright-factory` bundle implements a disciplined 4-stage pipeline across **API**, **UI**, and **E2E** layers:

1. **Planner (`{api,ui,e2e}-test-planner`)** — Read-only. Reads `OPENAPI_SPEC` (`.env`) and validates live UI via Playwright MCP. Writes automation-ready scenarios to `docs/scenarios/{api,ui,e2e}/` and stops on blockers.
2. **Writer (`{api,ui,e2e}-test-writer`)** — Simplicity beats architecture. Implements a single-file `.spec.ts` test that passes **twice in a row**.
3. **Refactor (`{api,ui,e2e}-test-refactor`)** — Refactors one working spec into production architecture (Page Objects, Components, Fixtures, `APIRequest`/`APISteps`, Zod models, Faker factories) without changing behavior.
4. **Code Review (`{api,ui,e2e}-test-code-review`)** — Strict Staff-level read-only audit against layer checklists. The orchestrator repeats it after Critical findings are fixed.

Run stages individually or coordinate them end-to-end with `/playwright-orchestrator`. It waits for your approval after the plan.

Start with the **API** layer: the E2E planner stops when the API requests and tests it relies on do not exist yet.

Tests that reveal a bug in your application keep the correct assertion and are marked with `test.fail()`. The run stays green, and the test turns red once the bug is fixed.

---

## Development & Validation

```bash
npm run typecheck   # Strict TypeScript check (tsc --noEmit)
npm run validate    # Validate src/ frontmatter, schemas, capabilities, and bundles.yaml
npm run build       # Regenerate plugins/, targets/, rules/, marketplaces, catalog/, README.md
npm run check       # Verify generated outputs match src/ (zero drift)
npm run lint        # Run typecheck + validate + check
npm test            # Run the tests
npm run deps:check  # List dependencies that have a newer version
npm run deps:update # Update all dependencies to the latest versions
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add new skills, agents, commands, rules, or bundles.

---

## Attribution & License

Released under the [MIT License](LICENSE).

This toolkit combines and adapts ideas and selected MIT-licensed skills from:
- **[awesome-agents-for-quality](https://github.com/jaktestowac/awesome-agents-for-quality)** by jaktestowac.pl / AI_Testers (MIT) — single-source multi-tool packaging architecture and curated QA automation skills (`unslop-tests`, `stabilizing-flaky-tests`, `diagnosing-test-failures`, `testing-api-contracts`, `mocking-network-and-time`, `automating-ci-test-pipelines`, `designing-functional-tests`, `reporting-bugs`, `auditing-accessibility`, and security testing methodology).
- **`agenci_XYZ`** — opinionated Playwright + TypeScript layered project architecture, setup procedure, and 4-stage `Planner → Writer → Refactor → Code Review` workflow.
