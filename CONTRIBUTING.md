# Contributing to `qa-agents`

## Source of Truth

Edit only files in `src/`, `bundles.yaml`, `docs/`, `scripts/`, or `tests/`. Never edit generated directories directly (`plugins/`, `targets/`, `rules/`, `catalog/`, or marketplace JSON files).

## Adding Content

1. **Skill:** Create `src/skills/<kebab-name>/SKILL.md` (with optional `resources/`) and add `<kebab-name>` to a bundle in `bundles.yaml`. Keep `SKILL.md` under 500 lines and host-neutral.
2. **Agent:** Create `src/agents/<kebab-name>.md` with `name`, `title`, `description`, `capabilities`, and optional `mcp`. Assign to a bundle in `bundles.yaml`.
3. **Command:** Create `src/commands/<kebab-name>.md` with `name`, `title`, `description`, optional `agent`, `mcp`, and `inputs`. Assign to a bundle in `bundles.yaml`.
4. **Rule:** Create `src/rules/<kebab-name>.md` with `description` and `applyTo` globs. Assign to a bundle in `bundles.yaml`.
5. **Rebuild & Verify:**
   ```bash
   npm run build
   npm run lint
   npm test
   ```

## TypeScript Scripting Standards

- All scripts in `scripts/` use pure **ESM** (`"type": "module"`, no CommonJS).
- Use `import type` for type-only imports and explicit `.ts` extensions on relative imports so scripts execute natively on Node.js (`>=22.18`) without a compile step.
- Verify with `npm run typecheck`.
