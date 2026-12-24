import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import YAML from 'yaml';
import { listAgents, listFiles, parseFrontmatter, repoRoot } from '../scripts/lib/collection.ts';

// These check the built files, so run `npm run build` after changing src/ or scripts/.
const read = (file: string): string => fs.readFileSync(path.join(repoRoot, file), 'utf8');
const json = (file: string) => JSON.parse(read(file));
const agents = listAgents().map((a) => ({ slug: a.slug, caps: a.data!.capabilities, mcp: a.data!.mcp ?? [] }));
const built = (dir: string, name: string): string => {
  const file = listFiles(path.join(repoRoot, dir)).find((f) => path.posix.basename(f) === name);
  assert.ok(file, `${name} not found in ${dir}`);
  return `${dir}/${file}`;
};

test('should name an owner in the Claude Code and Copilot marketplaces', () => {
  for (const file of ['.claude-plugin/marketplace.json', '.github/plugin/marketplace.json']) {
    assert.ok(json(file).owner.name, file);
  }
});

test('should give every Codex marketplace entry a local source, policy, and category', () => {
  for (const plugin of json('.agents/plugins/marketplace.json').plugins) {
    assert.equal(plugin.source.source, 'local');
    assert.ok(fs.existsSync(path.join(repoRoot, plugin.source.path, 'plugin.json')));
    assert.ok(plugin.policy.installation && plugin.policy.authentication && plugin.category);
  }
});

test('should declare a transport for each server in plugin mcp.json', () => {
  const files = listFiles(path.join(repoRoot, 'plugins')).filter((f) => path.posix.basename(f) === 'mcp.json');
  assert.ok(files.length > 0);
  for (const file of files) {
    for (const server of Object.values<{ type: string }>(json(`plugins/${file}`).mcpServers)) {
      assert.equal(server.type, 'stdio');
    }
  }
});

test('should let Claude Code plugin agents use the MCP server of their own plugin', () => {
  for (const { slug, mcp } of agents) {
    const file = built('plugins', `${slug}.md`);
    const { tools } = parseFrontmatter<{ tools: string[] }>(read(file)).data;
    assert.ok(Array.isArray(tools), file);
    for (const server of mcp) assert.ok(tools.includes(`mcp__plugin_${file.split('/')[1]}_${server}__*`), file);
  }
});

test('should ship Copilot plugin agents where Agent Plugins expects them', () => {
  for (const { slug } of agents) {
    assert.match(built('plugins', `${slug}.agent.md`), /\/com\.github\.copilot\/agents\//);
  }
});

test('should deny exactly the edit and shell tools an agent lacks in OpenCode', () => {
  for (const { slug, caps } of agents) {
    const { data } = parseFrontmatter<{ permissions?: unknown }>(read(built('targets/opencode', `${slug}.md`)));
    const expected = [
      ...(caps.includes('edit') ? [] : [{ action: 'edit', resource: '*', effect: 'deny' }]),
      ...(caps.includes('execute') ? [] : [{ action: 'shell', resource: '*', effect: 'deny' }]),
    ];
    assert.deepEqual(data.permissions ?? [], expected, slug);
  }
});

test('should forbid the edit tools an agent lacks in Vibe', () => {
  for (const { slug, caps } of agents) {
    const permission = caps.includes('edit') ? 'ask' : 'never';
    const toml = read(built('targets/vibe', `${slug}.toml`));
    for (const tool of ['write_file', 'edit']) {
      assert.ok(toml.includes(`[tools.${tool}]\npermission = "${permission}"`), `${slug}: ${tool}`);
    }
  }
});

test('should keep the shell on in Codex, which reads files through it', () => {
  for (const { slug } of agents) assert.doesNotMatch(read(built('targets/codex', `${slug}.toml`)), /shell_tool/);
});

test('should put OpenCode MCP servers under mcp.servers', () => {
  const example = read('targets/opencode/k6-performance/.opencode/mcp.example.jsonc').replace(/^\/\/.*\n/, '');
  assert.deepEqual(YAML.parse(example).mcp.servers.k6.command, ['npx', '-y', '@grafana/mcp-k6']);
});
