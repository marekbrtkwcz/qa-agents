import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { bundleMcpServers, listFiles, listRules, loadBundles, loadPackage, repoRoot } from './collection.ts';
import { opencodeMcpJsonc, rulesIndexMarkdown, vibeMcpToml } from './hosts.ts';
import { ALL_HOSTS, type HostId, type McpServerConfig } from './types.ts';

export const MARKER_START = '<!-- qa-agents:start -->';
export const MARKER_END = '<!-- qa-agents:end -->';
export const MANIFEST_PATH = '.qa-agents/manifest.json';

/** A problem the user can fix; reported without a stack trace, before anything is written. */
export class InstallError extends Error {}

type ServerSpec = Omit<McpServerConfig, 'name'>;

/** Bundles installed per host. */
export type Selection = Partial<Record<HostId, string[]>>;

/** What qa-agents owns under an install root. All paths are relative to that root. */
interface Manifest {
  schema: 1;
  version: string;
  installed: Selection;
  /** path -> sha256 of the content we wrote */
  files: Record<string, string>;
  agentsMd: Record<string, { created: boolean }>;
  mcp: Record<string, { created: boolean; servers: Record<string, ServerSpec> }>;
}

interface Desired {
  files: Map<string, Buffer>;
  agentsMd: Map<string, string>;
  mcp: Map<string, Map<string, ServerSpec>>;
}

export interface Plan {
  writes: Map<string, Buffer>;
  deletes: string[];
  warnings: string[];
}

export interface InstallStatus {
  version: string;
  installed: Selection;
  totalFiles: number;
  modifiedFiles: string[];
  missingFiles: string[];
  managedAgentsMd: string[];
  managedMcp: Record<string, string[]>;
}

export interface DoctorCheck {
  name: string;
  status: 'ok' | 'warn' | 'fail';
  detail: string;
}

const RULES_DIRS: Partial<Record<HostId, string>> = {
  codex: '.agents/rules',
  antigravity: '.agents/rules',
  vibe: '.vibe/rules',
  opencode: '.opencode/rules',
};

/** Files in targets/ that bundles share, so the installer composes them instead of copying. */
const COMPOSED_FILES = new Set([
  'AGENTS.md',
  '.mcp.json',
  '.agents/mcp_config.json',
  '.vibe/mcp.example.toml',
  '.opencode/mcp.example.jsonc',
]);

function sha256(content: Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function readIfExists(file: string): Buffer | null {
  try {
    return fs.readFileSync(file);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw new InstallError(`Cannot read ${file}: ${(err as Error).message}`);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Map a project-relative path to its place under the home directory. */
function globalPath(host: HostId, file: string): string {
  switch (host) {
    case 'copilot':
      return file.replace(/^\.github\//, '.copilot/');
    case 'antigravity':
      return file === 'AGENTS.md' ? '.gemini/config/AGENTS.md' : file.replace(/^\.agents\//, '.gemini/config/');
    case 'opencode':
      return file === 'AGENTS.md' ? '.config/opencode/AGENTS.md' : file.replace(/^\.opencode\//, '.config/opencode/');
    case 'codex':
      return file === 'AGENTS.md' ? '.codex/AGENTS.md' : file;
    case 'vibe':
      return file === 'AGENTS.md' ? '.vibe/AGENTS.md' : file;
    case 'claude':
      return file;
  }
}

/** JSON file that the host reads MCP servers from, when we can safely merge into it. */
function mcpJsonPath(host: HostId, isGlobal: boolean): string | null {
  if (host === 'claude') return isGlobal ? null : '.mcp.json';
  if (host === 'antigravity') return isGlobal ? '.gemini/config/mcp_config.json' : '.agents/mcp_config.json';
  return null;
}

function serversFor(bundleNames: string[]): McpServerConfig[] {
  const bundles = loadBundles();
  const byName = new Map(bundleNames.flatMap((b) => bundleMcpServers(bundles[b])).map((s) => [s.name, s]));
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function computeDesired(root: string, selection: Selection, isGlobal: boolean): Desired {
  const bundles = loadBundles();
  const allRules = listRules();
  const desired: Desired = { files: new Map(), agentsMd: new Map(), mcp: new Map() };
  const ruleDirs = new Map<string, Map<string, string>>();
  const place = (host: HostId, file: string): string => (isGlobal ? globalPath(host, file) : file);

  for (const host of ALL_HOSTS) {
    const bundleNames = selection[host] ?? [];
    for (const bundle of bundleNames) {
      const srcDir = path.join(repoRoot, 'targets', host, bundle);
      if (!fs.existsSync(srcDir)) {
        throw new InstallError(`Missing built target '${srcDir}'. Run \`npm run build\` inside qa-agents first.`);
      }
      for (const file of listFiles(srcDir)) {
        if (COMPOSED_FILES.has(file)) continue;
        const dest = place(host, file);
        const content = fs.readFileSync(path.join(srcDir, file));
        const other = desired.files.get(dest);
        if (other && !other.equals(content)) {
          throw new InstallError(`Selected tools need different content in the same file: ${dest}`);
        }
        desired.files.set(dest, content);
      }

      const rulesDir = RULES_DIRS[host];
      if (rulesDir) {
        const dest = place(host, 'AGENTS.md');
        const dirs = ruleDirs.get(dest) ?? new Map<string, string>();
        ruleDirs.set(dest, dirs);
        for (const slug of bundles[bundle].rules ?? []) {
          // Several hosts share one AGENTS.md; list each rule once, from the first host that has it.
          if (dirs.has(slug)) continue;
          const dir = path.posix.dirname(place(host, `${rulesDir}/${slug}.md`));
          dirs.set(slug, isGlobal ? path.join(root, dir).split(path.sep).join('/') : dir);
        }
      }
    }

    const servers = serversFor(bundleNames);
    if (servers.length === 0) continue;
    const mcpFile = mcpJsonPath(host, isGlobal);
    if (mcpFile) {
      desired.mcp.set(mcpFile, new Map(servers.map(({ name, ...spec }) => [name, spec])));
    } else if (host === 'vibe') {
      desired.files.set(place(host, '.vibe/mcp.example.toml'), Buffer.from(vibeMcpToml(servers)));
    } else if (host === 'opencode') {
      desired.files.set(place(host, '.opencode/mcp.example.jsonc'), Buffer.from(opencodeMcpJsonc(servers)));
    }
  }

  for (const [dest, dirs] of ruleDirs) {
    const rules = allRules.filter((r) => dirs.has(r.slug));
    if (rules.length)
      desired.agentsMd.set(
        dest,
        rulesIndexMarkdown(rules, (slug) => dirs.get(slug)!),
      );
  }
  return desired;
}

function emptyManifest(): Manifest {
  return { schema: 1, version: loadPackage().version, installed: {}, files: {}, agentsMd: {}, mcp: {} };
}

function loadManifest(root: string): Manifest | null {
  const file = path.join(root, MANIFEST_PATH);
  const raw = readIfExists(file);
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw.toString('utf8'));
  } catch (err) {
    throw new InstallError(`${file} is not valid JSON: ${(err as Error).message}`);
  }
  if (!isRecord(data) || data.schema !== 1 || ![data.installed, data.files, data.agentsMd, data.mcp].every(isRecord)) {
    throw new InstallError(`${file} has an unsupported format.`);
  }
  const manifest = data as unknown as Manifest;
  // The manifest may come from a cloned repository: never let it point outside the install root.
  for (const p of [manifest.files, manifest.agentsMd, manifest.mcp].flatMap((o) => Object.keys(o))) {
    const relative = path.relative(root, path.resolve(root, p));
    if (!relative || relative.split(path.sep)[0] === '..' || path.isAbsolute(relative)) {
      throw new InstallError(`${file} lists a path outside the install directory: ${p}`);
    }
  }
  return manifest;
}

/** Replace, add, or (with section null) remove the managed section. */
function mergeAgentsMd(file: string, existing: string, section: string | null): string {
  const start = existing.indexOf(MARKER_START);
  const end = existing.indexOf(MARKER_END);
  if ((start === -1) !== (end === -1) || end < start) {
    throw new InstallError(`${file} has a damaged qa-agents section: restore or remove both markers, then retry.`);
  }
  const block = section === null ? '' : `${MARKER_START}\n${section.trim()}\n${MARKER_END}\n`;
  if (start !== -1) {
    const before = existing.slice(0, start);
    const after = existing.slice(end + MARKER_END.length).replace(/^\r?\n/, '');
    if (section === null && !after) return before.replace(/(\r?\n)\r?\n$/, '$1');
    return `${before}${block}${after}`;
  }
  if (!block || !existing) return existing || block;
  return `${existing}${existing.endsWith('\n') ? '\n' : '\n\n'}${block}`;
}

function planMcpFile(
  file: string,
  raw: string | null,
  owned: Manifest['mcp'][string] | undefined,
  wanted: Map<string, ServerSpec>,
  warnings: string[],
): { content: string | null; owned: Manifest['mcp'][string] | null } {
  let doc: unknown = {};
  if (raw?.trim()) {
    try {
      doc = JSON.parse(raw);
    } catch (err) {
      throw new InstallError(`${file} is not valid JSON, so it cannot be merged: ${(err as Error).message}`);
    }
  }
  if (!isRecord(doc) || (doc.mcpServers !== undefined && !isRecord(doc.mcpServers))) {
    throw new InstallError(`${file} must be a JSON object with an 'mcpServers' object.`);
  }
  const before = (doc.mcpServers ?? {}) as Record<string, unknown>;
  const servers = { ...before };
  const nowOwned: Record<string, ServerSpec> = {};

  for (const [name, spec] of Object.entries(owned?.servers ?? {})) {
    if (!Object.hasOwn(servers, name)) continue;
    if (isDeepStrictEqual(servers[name], spec)) delete servers[name];
    else warnings.push(`${file}: kept MCP server '${name}', it was changed after installation`);
  }
  for (const [name, spec] of wanted) {
    if (Object.hasOwn(servers, name)) {
      const ours = owned?.servers[name];
      if (ours) nowOwned[name] = ours;
      else if (!isDeepStrictEqual(servers[name], spec)) {
        warnings.push(`${file}: kept your own MCP server '${name}'`);
      }
      continue;
    }
    servers[name] = spec;
    nowOwned[name] = spec;
  }

  const created = owned?.created ?? raw === null;
  const nextOwned = Object.keys(nowOwned).length ? { created, servers: nowOwned } : null;
  if (isDeepStrictEqual(before, servers)) return { content: raw, owned: nextOwned };

  const next: Record<string, unknown> = { ...doc, mcpServers: servers };
  if (created && Object.keys(servers).length === 0 && Object.keys(next).length === 1) {
    return { content: null, owned: nextOwned };
  }
  const indent = /^\{\r?\n([ \t]+)/.exec(raw ?? '')?.[1] ?? 2;
  return { content: `${JSON.stringify(next, null, indent)}\n`, owned: nextOwned };
}

/** Installed selection recorded for a root, without bundles or tools that no longer exist. */
export function installedSelection(root: string): Selection {
  const known = Object.keys(loadBundles());
  const recorded = loadManifest(root)?.installed ?? {};
  const result: Selection = {};
  for (const host of ALL_HOSTS) {
    const names = known.filter((b) => recorded[host]?.includes(b));
    if (names.length) result[host] = names;
  }
  return result;
}

/** Work out every change that brings `root` to exactly `selection`. Writes nothing. */
export function planChanges(root: string, selection: Selection, options: { isGlobal: boolean; force: boolean }): Plan {
  const old = loadManifest(root) ?? emptyManifest();
  const desired = computeDesired(root, selection, options.isGlobal);
  const next: Manifest = { ...emptyManifest(), installed: selection };
  const plan: Plan = { writes: new Map(), deletes: [], warnings: [] };
  const abs = (p: string): string => path.join(root, p);

  for (const [file, content] of desired.files) {
    const current = readIfExists(abs(file));
    const recorded = old.files[file];
    if (current && !current.equals(content) && sha256(current) !== recorded && !options.force) {
      plan.warnings.push(`kept ${file}: it differs from the qa-agents version (use --force to overwrite)`);
      if (recorded !== undefined) next.files[file] = recorded;
      continue;
    }
    const shouldWrite = !current?.equals(content);
    if (shouldWrite) plan.writes.set(file, content);
    // A matching pre-existing file is not ours unless it was already managed.
    // Force takes ownership only when it actually overwrites that file.
    if (recorded !== undefined || current === null || (options.force && shouldWrite)) {
      next.files[file] = sha256(content);
    }
  }
  for (const [file, recorded] of Object.entries(old.files)) {
    if (desired.files.has(file)) continue;
    const current = readIfExists(abs(file));
    if (!current) continue;
    if (sha256(current) === recorded || options.force) plan.deletes.push(file);
    else plan.warnings.push(`kept ${file}: it was changed after installation (use --force to delete)`);
  }

  for (const file of new Set([...Object.keys(old.agentsMd), ...desired.agentsMd.keys()])) {
    const current = readIfExists(abs(file))?.toString('utf8') ?? null;
    const section = desired.agentsMd.get(file) ?? null;
    if (current === null && section === null) continue;
    const created = old.agentsMd[file]?.created ?? current === null;
    const merged = mergeAgentsMd(file, current ?? '', section);
    if (section !== null) next.agentsMd[file] = { created };
    if (section === null && created && !merged.trim()) plan.deletes.push(file);
    else if (merged !== current) plan.writes.set(file, Buffer.from(merged));
  }

  for (const file of new Set([...Object.keys(old.mcp), ...desired.mcp.keys()])) {
    const raw = readIfExists(abs(file))?.toString('utf8') ?? null;
    const result = planMcpFile(file, raw, old.mcp[file], desired.mcp.get(file) ?? new Map(), plan.warnings);
    if (result.owned) next.mcp[file] = result.owned;
    if (result.content === null) {
      if (raw !== null) plan.deletes.push(file);
    } else if (result.content !== raw) plan.writes.set(file, Buffer.from(result.content));
  }

  const manifest = Buffer.from(`${JSON.stringify(next, null, 2)}\n`);
  const currentManifest = readIfExists(abs(MANIFEST_PATH));
  if (Object.keys(selection).length === 0) {
    if (currentManifest) plan.deletes.push(MANIFEST_PATH);
  } else if (!currentManifest?.equals(manifest)) {
    // Last, so an interrupted run is simply completed by the next one.
    plan.writes.set(MANIFEST_PATH, manifest);
  }
  return plan;
}

export function applyPlan(root: string, plan: Plan): void {
  for (const file of plan.deletes) {
    fs.rmSync(path.join(root, file), { force: true });
    let dir = path.dirname(path.join(root, file));
    while (dir !== root && fs.existsSync(dir) && fs.readdirSync(dir).length === 0) {
      fs.rmdirSync(dir);
      dir = path.dirname(dir);
    }
  }
  for (const [file, content] of plan.writes) {
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
  }
}

/** Inspect the current installation recorded in `.qa-agents/manifest.json`. */
export function inspectStatus(root: string): InstallStatus | null {
  const manifest = loadManifest(root);
  if (!manifest) return null;
  const modifiedFiles: string[] = [];
  const missingFiles: string[] = [];
  for (const [file, recorded] of Object.entries(manifest.files).sort(([a], [b]) => a.localeCompare(b))) {
    const current = readIfExists(path.join(root, file));
    if (!current) missingFiles.push(file);
    else if (sha256(current) !== recorded) modifiedFiles.push(file);
  }
  const managedMcp: Record<string, string[]> = {};
  for (const [file, entry] of Object.entries(manifest.mcp).sort(([a], [b]) => a.localeCompare(b))) {
    managedMcp[file] = Object.keys(entry.servers).sort();
  }
  return {
    version: manifest.version,
    installed: installedSelection(root),
    totalFiles: Object.keys(manifest.files).length,
    modifiedFiles,
    missingFiles,
    managedAgentsMd: Object.keys(manifest.agentsMd).sort(),
    managedMcp,
  };
}

function k6InstallHint(platform: NodeJS.Platform = process.platform): string {
  switch (platform) {
    case 'win32':
      return 'run `winget install GrafanaLabs.k6` (or `winget upgrade GrafanaLabs.k6`)';
    case 'darwin':
      return 'run `brew install k6` (or `brew upgrade k6`)';
    default:
      return 'install/upgrade via Grafana apt/dnf repo or `brew install k6` (https://grafana.com/docs/k6/latest/set-up/install-k6/)';
  }
}

/** First k6 release that downloads `k6 x` subcommand extensions, such as `k6 x mcp`, by itself. */
const K6_MIN_VERSION = [1, 7, 0] as const;

interface K6Inspection {
  status: 'ok' | 'missing' | 'outdated';
  version?: string;
  issue?: string;
}

/** Checks only the version: running `k6 x mcp` here would make k6 download a custom build. */
function inspectK6Cli(): K6Inspection {
  const result = spawnSync('k6', ['version'], { encoding: 'utf8', timeout: 3000 });
  if (result.error || result.status !== 0) {
    return { status: 'missing', issue: `k6 was not found on PATH — ${k6InstallHint()}` };
  }
  const match = /\bv?(\d+)\.(\d+)\.(\d+)/.exec(result.stdout);
  if (!match) return { status: 'ok', version: result.stdout.trim() || 'custom build' };
  const version = match.slice(1).map(Number);
  const versionStr = version.join('.');
  const firstDifference = version.map((part, i) => part - K6_MIN_VERSION[i]).find((diff) => diff !== 0) ?? 0;
  if (firstDifference >= 0) return { status: 'ok', version: versionStr };
  return {
    status: 'outdated',
    version: versionStr,
    issue: `k6 ${versionStr} is too old for \`k6 x mcp\`, which needs ${K6_MIN_VERSION.join('.')} or later — ${k6InstallHint()}`,
  };
}

function checkK6Cli(): string | null {
  return inspectK6Cli().issue ?? null;
}

/** Check local runtime prerequisites (Node.js, npx for Playwright MCP, optional k6 CLI). */
export function runDoctor(): DoctorCheck[] {
  const checks: DoctorCheck[] = [];

  const nodeMajor = Number(process.versions.node.split('.')[0]);
  checks.push(
    nodeMajor >= 26
      ? { name: 'node', status: 'ok', detail: `Node.js v${process.versions.node} (>=26 required)` }
      : { name: 'node', status: 'fail', detail: `Node.js v${process.versions.node} is too old (>=26 required)` },
  );

  const npxResult = spawnSync('npx', ['--version'], { encoding: 'utf8', timeout: 3000 });
  checks.push(
    !npxResult.error && npxResult.status === 0
      ? { name: 'npx', status: 'ok', detail: `npx ${npxResult.stdout.trim()} (required for @playwright/mcp)` }
      : { name: 'npx', status: 'warn', detail: 'npx was not found on PATH (required for @playwright/mcp)' },
  );

  const k6 = inspectK6Cli();
  if (k6.status === 'ok') {
    checks.push({ name: 'k6', status: 'ok', detail: `k6 ${k6.version} (ready for k6-performance & \`k6 x mcp\`)` });
  } else {
    checks.push({ name: 'k6', status: 'warn', detail: `${k6.issue} (optional — only needed for k6-performance)` });
  }

  return checks;
}

/** Manual steps left after an install: MCP configs we do not edit, and tool prerequisites. */
export function mcpHints(hosts: HostId[], bundleNames: string[], isGlobal: boolean): string[] {
  const servers = serversFor(bundleNames);
  if (servers.length === 0) return [];
  const commandLine = (s: McpServerConfig): string => [s.command, ...(s.args ?? [])].join(' ');
  const hints = hosts.flatMap((host) => {
    switch (host) {
      case 'claude':
        return isGlobal
          ? servers.map((s) => `claude: run \`claude mcp add --scope user ${s.name} -- ${commandLine(s)}\``)
          : [];
      case 'codex':
        return servers.map((s) => `codex: run \`codex mcp add ${s.name} -- ${commandLine(s)}\``);
      case 'copilot':
        return servers.map((s) => `copilot: add MCP server '${s.name}' (${commandLine(s)}) in its MCP settings`);
      case 'vibe':
        return [`vibe: copy ${isGlobal ? '~/' : ''}.vibe/mcp.example.toml into your Vibe config.toml`];
      case 'opencode':
        return [
          `opencode: merge ${isGlobal ? '~/.config/opencode' : '.opencode'}/mcp.example.jsonc into opencode.jsonc`,
        ];
      default:
        return [];
    }
  });
  if (servers.some((s) => s.name === 'playwright')) {
    hints.push('all tools: run `npx -y @playwright/mcp@latest install-browser chromium` once to download the browser');
  }
  if (servers.some((s) => s.name === 'k6')) {
    const k6Issue = checkK6Cli();
    if (k6Issue) hints.push(`all tools: ${k6Issue}`);
  }
  return hints;
}
