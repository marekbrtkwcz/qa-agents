import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const cli = path.resolve(import.meta.dirname, '../scripts/install.ts');
let base: string;
let project: string;
let home: string;
let bin: string;

beforeEach(() => {
  base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'qa-agents-test-')));
  project = path.join(base, 'project');
  home = path.join(base, 'home');
  fs.mkdirSync(project);
  fs.mkdirSync(home);
  bin = path.join(base, 'bin');
  fs.mkdirSync(bin);
});
afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

function run(...args: string[]): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: project,
    // Only fake tools on PATH, so results do not depend on what this machine has installed.
    env: { ...process.env, HOME: home, USERPROFILE: home, PATH: bin },
    encoding: 'utf8',
  });
  return { status: result.status, output: result.stdout + result.stderr };
}
function ok(...args: string[]): string {
  const { status, output } = run(...args);
  assert.equal(status, 0, output);
  return output;
}
const at = (file: string): string => path.join(project, file);
const read = (file: string): string => fs.readFileSync(at(file), 'utf8');
const write = (file: string, content: string): void => {
  fs.mkdirSync(path.dirname(at(file)), { recursive: true });
  fs.writeFileSync(at(file), content);
};
const servers = (file: string): string[] => Object.keys(JSON.parse(read(file)).mcpServers).sort();
function snapshot(dir: string): Record<string, string> {
  return Object.fromEntries(
    fs
      .readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => path.join(e.parentPath, e.name))
      .sort()
      .map((f) => [path.relative(dir, f), fs.readFileSync(f, 'utf8')]),
  );
}

const SKILL = '.claude/skills/k6-performance-testing/SKILL.md';

test('should merge MCP servers from all bundles with the user config', () => {
  write('.mcp.json', '{"other":1,"mcpServers":{"mine":{"command":"x"}}}');
  ok('install', '--tools', 'claude');
  assert.deepEqual(servers('.mcp.json'), ['k6', 'mine', 'playwright']);
  assert.equal(JSON.parse(read('.mcp.json')).other, 1);
});

test('should keep a user MCP server that has the same name as ours', () => {
  write('.mcp.json', '{"mcpServers":{"playwright":{"command":"custom"}}}');
  assert.match(ok('install', '--tools', 'claude', '--force'), /kept your own MCP server 'playwright'/);
  assert.equal(JSON.parse(read('.mcp.json')).mcpServers.playwright.command, 'custom');
  ok('uninstall');
  assert.deepEqual(servers('.mcp.json'), ['playwright']);
});

test('should run Playwright MCP on Chromium and say how to download it', () => {
  assert.match(ok('install', '--tools', 'claude'), /install-browser chromium/);
  assert.deepEqual(JSON.parse(read('.mcp.json')).mcpServers.playwright.args.slice(-2), ['--browser', 'chromium']);
  assert.doesNotMatch(ok('install', '--tools', 'claude', '--bundles', 'k6-performance'), /install-browser/);
});

function fakeK6(version: string): void {
  const script = `#!/bin/sh\necho "$@" >> '${path.join(base, 'k6-calls')}'\necho 'k6 ${version} (commit/abc, go1.26.11, linux/amd64)'\n`;
  fs.writeFileSync(path.join(bin, 'k6'), script, { mode: 0o755 });
}
const installK6 = (): string => ok('install', '--tools', 'claude', '--bundles', 'k6-performance');

test('should say when k6 is missing', () => {
  assert.match(installK6(), /k6 was not found on PATH/);
});

for (const version of ['v0.57.0', 'v1.6.9']) {
  test(`should say that k6 ${version} is too old`, () => {
    fakeK6(version);
    assert.match(installK6(), /is too old for `k6 x mcp`, which needs 1\.7\.0/);
  });
}

for (const version of ['v1.7.0', 'v1.10.0', 'v2.4.0', '(devel)']) {
  test(`should accept k6 ${version} and only ask for its version`, () => {
    fakeK6(version);
    assert.doesNotMatch(installK6(), /k6 was not found|too old/);
    assert.equal(fs.readFileSync(path.join(base, 'k6-calls'), 'utf8'), 'version\n');
  });
}

test('should list MCP servers from all bundles in example files', () => {
  ok('install', '--tools', 'vibe,opencode');
  for (const file of ['.vibe/mcp.example.toml', '.opencode/mcp.example.jsonc']) {
    assert.match(read(file), /@playwright\/mcp/);
    assert.match(read(file), /"k6"[\s\S]*"x"[\s\S]*"mcp"/);
  }
});

test('should keep earlier rules when another bundle is installed', () => {
  write('AGENTS.md', '# mine\n');
  ok('install', '--tools', 'codex', '--bundles', 'playwright-factory');
  ok('install', '--tools', 'codex', '--bundles', 'k6-performance');
  const content = read('AGENTS.md');
  assert.ok(content.startsWith('# mine\n'));
  assert.match(content, /playwright-ui\.md/);
  assert.match(content, /k6-performance\.md/);
  assert.equal(content.split('qa-agents:start').length, 2);
});

test('should list each rule once when tools share AGENTS.md', () => {
  ok('install', '--tools', 'all');
  assert.equal(read('AGENTS.md').split('[playwright-ui]').length, 2);
});

for (const args of [
  ['--dryrun'],
  ['--dry-run=true'],
  ['--dry-run', 'true'],
  ['--bundels', 'k6-performance'],
  ['--bundles', 'nope'],
  ['--bundles', ','],
  ['--bundles'],
  ['--global', '--target', 'x'],
]) {
  test(`should reject ${args.join(' ')} without writing`, () => {
    const { status, output } = run('install', '--tools', 'claude', ...args);
    assert.equal(status, 1, output);
    assert.doesNotMatch(output, /\n\s+at /);
    assert.deepEqual({ ...snapshot(project), ...snapshot(home) }, {});
  });
}

test('should honor --target=<dir> and write nothing on --dry-run', () => {
  ok('install', '--tools', 'claude', '--target=sub', '--dry-run');
  assert.deepEqual(snapshot(project), {});
  ok('install', '--tools', 'claude', '--target=sub');
  assert.deepEqual(fs.readdirSync(project), ['sub']);
});

for (const [file, content] of [
  ['.mcp.json', '{ // comment\n}'],
  ['.mcp.json', '{"mcpServers":[]}'],
  ['AGENTS.md', '<!-- qa-agents:start -->\nbroken\n'],
]) {
  test(`should write nothing when ${file} is unusable: ${JSON.stringify(content)}`, () => {
    write(file, content);
    assert.equal(run('install', '--tools', 'claude,codex').status, 1);
    assert.deepEqual(snapshot(project), { [file]: content });
  });
}

test('should restore the original project on uninstall', () => {
  write('AGENTS.md', '# mine\n');
  write('.mcp.json', '{\n  "mcpServers": {\n    "mine": {\n      "command": "x"\n    }\n  }\n}\n');
  write('.claude/skills/own/SKILL.md', 'own');
  const before = snapshot(project);
  ok('install', '--tools', 'all');
  ok('uninstall');
  assert.deepEqual(snapshot(project), before);
  assert.deepEqual(fs.readdirSync(project).sort(), ['.claude', '.mcp.json', 'AGENTS.md']);
});

test('should leave an empty project empty after uninstall', () => {
  ok('install', '--tools', 'all');
  ok('uninstall');
  assert.deepEqual(fs.readdirSync(project), []);
});

test('should preserve a pre-existing file that matches the generated content', () => {
  const generated = fs.readFileSync(
    path.resolve(import.meta.dirname, '../targets/claude/k6-performance', SKILL),
    'utf8',
  );
  write(SKILL, generated);
  const before = snapshot(project);

  ok('install', '--tools', 'claude', '--bundles', 'k6-performance');

  const manifest = JSON.parse(read('.qa-agents/manifest.json'));
  assert.equal(manifest.files[SKILL], undefined);
  ok('uninstall', '--tools', 'claude', '--bundles', 'k6-performance');
  assert.deepEqual(snapshot(project), before);
});

test('should uninstall only the selected part and keep shared files', () => {
  ok('install', '--tools', 'antigravity', '--bundles', 'k6-performance');
  const before = snapshot(project);
  ok('install', '--tools', 'codex', '--bundles', 'k6-performance,qa-automation');
  ok('uninstall', '--tools', 'codex');
  assert.deepEqual(snapshot(project), before);
});

test('should keep files changed by hand unless --force is given', () => {
  ok('install', '--tools', 'claude');
  const original = read(SKILL);
  write(SKILL, 'edited');
  assert.match(ok('install', '--tools', 'claude'), /kept .*k6-performance-testing/);
  assert.equal(read(SKILL), 'edited');
  ok('install', '--tools', 'claude', '--force');
  assert.equal(read(SKILL), original);
  write(SKILL, 'edited');
  ok('uninstall');
  assert.deepEqual(snapshot(project), { [SKILL]: 'edited' });
});

test('should remove files that a newer version no longer ships', () => {
  ok('install', '--tools', 'claude', '--bundles', 'k6-performance');
  const stale = '.claude/skills/old/SKILL.md';
  write(stale, read(SKILL));
  const manifest = JSON.parse(read('.qa-agents/manifest.json'));
  manifest.files[stale] = manifest.files[SKILL];
  write('.qa-agents/manifest.json', JSON.stringify(manifest));
  ok('install', '--tools', 'claude', '--bundles', 'k6-performance');
  assert.ok(!fs.existsSync(at(stale)));
});

test('should change nothing when run twice', () => {
  ok('install', '--tools', 'all');
  assert.match(ok('install', '--tools', 'all'), /Wrote 0 file\(s\), deleted 0/);
});

test('should refuse a manifest that points outside the project', () => {
  fs.writeFileSync(path.join(base, 'victim'), 'x');
  const manifest = { schema: 1, installed: {}, files: { '../victim': 'x' }, agentsMd: {}, mcp: {} };
  write('.qa-agents/manifest.json', JSON.stringify(manifest));
  assert.equal(run('uninstall', '--force').status, 1);
  assert.ok(fs.existsSync(path.join(base, 'victim')));
});

test('should install globally with working rule links and uninstall cleanly', () => {
  const output = ok('install', '--global', '--tools', 'all');
  assert.match(output, /claude mcp add --scope user playwright/);
  assert.ok(!fs.existsSync(path.join(home, '.mcp.json')));
  for (const file of ['.codex', '.vibe', '.config/opencode', '.gemini/config']) {
    const content = fs.readFileSync(path.join(home, file, 'AGENTS.md'), 'utf8');
    const links = [...content.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    assert.equal(links.length, 6);
    for (const link of links) assert.ok(path.isAbsolute(link) && fs.existsSync(link), link);
  }
  assert.deepEqual(snapshot(project), {});
  ok('uninstall', '--global');
  assert.deepEqual(fs.readdirSync(home), []);
});

test('should not print MCP hints or probe k6 on --dry-run', () => {
  fakeK6('v1.7.0');
  const output = ok('install', '--tools', 'all', '--bundles', 'k6-performance', '--dry-run');
  assert.doesNotMatch(output, /Finish the MCP setup by hand/);
  assert.ok(!fs.existsSync(path.join(base, 'k6-calls')));
});

test('should report status before install, when clean, and when files are modified or missing', () => {
  assert.match(ok('status'), /Nothing installed/);
  ok('install', '--tools', 'claude', '--bundles', 'k6-performance');
  const clean = ok('status');
  assert.match(clean, /claude\s+k6-performance/);
  assert.match(clean, /All managed files match the manifest/);

  write(SKILL, 'modified by user');
  assert.match(ok('status'), /modified by hand: .*k6-performance-testing\/SKILL\.md/);

  fs.rmSync(at(SKILL));
  assert.match(ok('status'), /missing on disk: .*k6-performance-testing\/SKILL\.md/);
});

test('should run doctor checks for node, npx, and k6', () => {
  const withoutTools = ok('doctor');
  assert.match(withoutTools, /node: Node\.js v\d+/);
  assert.match(withoutTools, /npx was not found on PATH/);
  assert.match(withoutTools, /k6 was not found on PATH/);

  fakeK6('v1.7.0');
  const withK6 = ok('doctor');
  assert.match(withK6, /k6: k6 1\.7\.0/);
});
