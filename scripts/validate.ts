#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import {
  listAgents,
  listCommands,
  listFiles,
  listMcpServers,
  listPacks,
  listRules,
  listSkills,
  loadBundles,
  rel,
  srcRoot,
} from './lib/collection.ts';
import { CAPABILITIES } from './lib/hosts.ts';
import { createLogger } from './lib/log.ts';
import { findMissingResources, findReferences } from './lib/references.ts';
import type { Capability } from './lib/types.ts';

const log = createLogger('validate');
const errors: string[] = [];
const warnings: string[] = [];

const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const ALLOWED_SKILL_KEYS = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools',
  'argument-hint',
  'user-invocable',
]);
const ALLOWED_AGENT_KEYS = new Set(['name', 'title', 'description', 'capabilities', 'mcp']);
const ALLOWED_COMMAND_KEYS = new Set(['name', 'title', 'description', 'agent', 'mcp', 'inputs']);
const ALLOWED_RULE_KEYS = new Set(['description', 'applyTo']);
const HOST_NAMES = /\b(GitHub Copilot|Claude Code|OpenAI Codex|Mistral Vibe|OpenCode|Antigravity)\b/;

log.intro('validating src/ and bundles.yaml');

const seenNames = new Map<string, string>();
function registerName(name: string, where: string): void {
  const prev = seenNames.get(name);
  if (prev) {
    errors.push(`${where}: duplicate name '${name}' (already defined in ${prev})`);
  } else {
    seenNames.set(name, where);
  }
}

// 1. MCP Servers
const mcpServers = listMcpServers();
const mcpNames = new Set<string>();
for (const server of mcpServers) {
  const where = rel(server.file);
  if (server.error || !server.data) {
    errors.push(`${where}: ${server.error ?? 'invalid YAML'}`);
    continue;
  }
  if (server.data.name !== server.slug) {
    errors.push(`${where}: name '${server.data.name}' must match filename '${server.slug}'`);
  }
  if (typeof server.data.command !== 'string' || !server.data.command.trim()) {
    errors.push(`${where}: missing command`);
  }
  if (server.data.args !== undefined && !Array.isArray(server.data.args)) {
    errors.push(`${where}: args must be an array`);
  }
  mcpNames.add(server.slug);
}

// 2. Skills
const skills = listSkills();
const skillNames = new Set<string>();
for (const skill of skills) {
  const where = rel(skill.file);
  if (!skill.exists) {
    errors.push(`${rel(skill.dir)}: missing SKILL.md`);
    continue;
  }
  if (skill.error || !skill.data) {
    errors.push(`${where}: ${skill.error ?? 'invalid frontmatter'}`);
    continue;
  }
  if (skill.data.name !== skill.folder) {
    errors.push(`${where}: name '${skill.data.name}' does not match folder '${skill.folder}'`);
  }
  if (!NAME_PATTERN.test(skill.folder) || skill.folder.length > 64) {
    errors.push(`${where}: name must be kebab-case (max 64 chars)`);
  }
  if (typeof skill.data.description !== 'string' || !skill.data.description.trim()) {
    errors.push(`${where}: missing description`);
  } else if (skill.data.description.length > 1024) {
    errors.push(`${where}: description exceeds 1024 chars`);
  }
  for (const key of Object.keys(skill.data)) {
    if (!ALLOWED_SKILL_KEYS.has(key)) {
      errors.push(`${where}: unsupported skill frontmatter key '${key}'`);
    }
  }
  if (skill.lineCount > 500) {
    warnings.push(`${where}: SKILL.md is ${skill.lineCount} lines (> 500) — move detail to resources/`);
  }
  for (const file of listFiles(skill.dir).filter((f) => f.endsWith('.md'))) {
    const lines = fs.readFileSync(path.join(skill.dir, file), 'utf8').split('\n');
    lines.forEach((line, idx) => {
      const hit = HOST_NAMES.exec(line);
      if (hit) warnings.push(`${rel(path.join(skill.dir, file))}:${idx + 1}: mentions host '${hit[1]}'`);
    });
  }
  registerName(skill.folder, where);
  skillNames.add(skill.folder);
}

// 3. Agents
const agents = listAgents();
const agentNames = new Set<string>();
for (const agent of agents) {
  const where = rel(agent.file);
  if (agent.error || !agent.data) {
    errors.push(`${where}: ${agent.error ?? 'invalid frontmatter'}`);
    continue;
  }
  if (agent.data.name !== agent.slug) {
    errors.push(`${where}: name '${agent.data.name}' must match filename '${agent.slug}'`);
  }
  if (!NAME_PATTERN.test(agent.slug)) {
    errors.push(`${where}: agent name must be kebab-case`);
  }
  if (!agent.data.description?.trim()) {
    errors.push(`${where}: missing description`);
  }
  if (!Array.isArray(agent.data.capabilities) || agent.data.capabilities.length === 0) {
    errors.push(`${where}: capabilities must be a non-empty array`);
  } else {
    for (const cap of agent.data.capabilities) {
      if (!(cap in CAPABILITIES)) {
        errors.push(`${where}: unknown capability '${cap as string}'`);
      }
    }
  }
  for (const server of agent.data.mcp ?? []) {
    if (!mcpNames.has(server)) {
      errors.push(`${where}: unknown MCP server '${server}'`);
    }
  }
  for (const key of Object.keys(agent.data)) {
    if (!ALLOWED_AGENT_KEYS.has(key)) {
      errors.push(`${where}: unsupported agent frontmatter key '${key}'`);
    }
  }
  registerName(agent.slug, where);
  agentNames.add(agent.slug);
}

// 4. Commands
const commands = listCommands();
const commandNames = new Set<string>();
for (const command of commands) {
  const where = rel(command.file);
  if (command.error || !command.data) {
    errors.push(`${where}: ${command.error ?? 'invalid frontmatter'}`);
    continue;
  }
  if (command.data.name !== command.slug) {
    errors.push(`${where}: name '${command.data.name}' must match filename '${command.slug}'`);
  }
  if (!NAME_PATTERN.test(command.slug)) {
    errors.push(`${where}: command name must be kebab-case`);
  }
  if (!command.data.description?.trim()) {
    errors.push(`${where}: missing description`);
  }
  if (command.data.agent && !agentNames.has(command.data.agent)) {
    errors.push(`${where}: unknown agent '${command.data.agent}'`);
  }
  for (const server of command.data.mcp ?? []) {
    if (!mcpNames.has(server)) {
      errors.push(`${where}: unknown MCP server '${server}'`);
    }
  }
  for (const key of Object.keys(command.data)) {
    if (!ALLOWED_COMMAND_KEYS.has(key)) {
      errors.push(`${where}: unsupported command frontmatter key '${key}'`);
    }
  }
  registerName(command.slug, where);
  commandNames.add(command.slug);
}

// 5. Rules
const rules = listRules();
const ruleNames = new Set<string>();
for (const rule of rules) {
  const where = rel(rule.file);
  if (rule.error || !rule.data) {
    errors.push(`${where}: ${rule.error ?? 'invalid frontmatter'}`);
    continue;
  }
  if (!rule.data.description?.trim()) {
    errors.push(`${where}: missing description`);
  }
  if (!Array.isArray(rule.data.applyTo) || rule.data.applyTo.length === 0) {
    errors.push(`${where}: applyTo must be a non-empty list of globs`);
  }
  for (const key of Object.keys(rule.data)) {
    if (!ALLOWED_RULE_KEYS.has(key)) {
      errors.push(`${where}: unsupported rule frontmatter key '${key}'`);
    }
  }
  ruleNames.add(rule.slug);
}

// 6. Packs
const packs = listPacks();
const packNames = new Set<string>();
for (const pack of packs) {
  const where = rel(pack.dir);
  if (pack.error || !pack.data) {
    errors.push(`${where}: ${pack.error ?? 'invalid pack'}`);
    continue;
  }
  if (!pack.data.title?.trim() || !pack.data.description?.trim()) {
    errors.push(`${where}/pack.yaml: missing title or description`);
  }
  for (const agentName of pack.data.agents ?? []) {
    if (!agentNames.has(agentName)) {
      errors.push(`${where}/pack.yaml: unknown agent '${agentName}'`);
    }
  }
  for (const server of pack.data.mcp ?? []) {
    if (!mcpNames.has(server)) {
      errors.push(`${where}/pack.yaml: unknown MCP server '${server}'`);
    }
  }
  registerName(pack.slug, `${where}/pack.yaml`);
  packNames.add(pack.slug);
}

// 7. Bundle membership
const bundles = loadBundles();
const assignedSkills = new Set<string>();
const assignedCommands = new Set<string>();
const assignedAgents = new Set<string>();
const assignedRules = new Set<string>();
const assignedPacks = new Set<string>();

function checkMembership(
  bundleName: string,
  kind: string,
  items: string[] | undefined,
  known: Set<string>,
  assigned: Set<string>,
): void {
  for (const item of items ?? []) {
    if (!known.has(item)) {
      errors.push(`bundles.yaml (${bundleName}): unknown ${kind} '${item}'`);
    } else if (assigned.has(item)) {
      errors.push(`bundles.yaml (${bundleName}): ${kind} '${item}' is assigned to multiple bundles`);
    } else {
      assigned.add(item);
    }
  }
}

for (const [bundleName, spec] of Object.entries(bundles)) {
  if (!NAME_PATTERN.test(bundleName)) {
    errors.push(`bundles.yaml: bundle name '${bundleName}' must be kebab-case`);
  }
  checkMembership(bundleName, 'skill', spec.skills, skillNames, assignedSkills);
  checkMembership(bundleName, 'command', spec.commands, commandNames, assignedCommands);
  checkMembership(bundleName, 'agent', spec.agents, agentNames, assignedAgents);
  checkMembership(bundleName, 'rule', spec.rules, ruleNames, assignedRules);
  checkMembership(bundleName, 'pack', spec.packs, packNames, assignedPacks);
  for (const server of spec.mcp ?? []) {
    if (!mcpNames.has(server)) {
      errors.push(`bundles.yaml (${bundleName}): unknown MCP server '${server}'`);
    }
  }
}

for (const s of skillNames) if (!assignedSkills.has(s)) errors.push(`Unassigned skill: '${s}'`);
for (const c of commandNames) if (!assignedCommands.has(c)) errors.push(`Unassigned command: '${c}'`);
for (const a of agentNames) if (!assignedAgents.has(a)) errors.push(`Unassigned agent: '${a}'`);
for (const r of ruleNames) if (!assignedRules.has(r)) errors.push(`Unassigned rule: '${r}'`);
for (const p of packNames) if (!assignedPacks.has(p)) errors.push(`Unassigned pack: '${p}'`);

// 8. References between skills, agents, and commands
for (const file of listFiles(srcRoot).filter((f) => f.endsWith('.md'))) {
  const text = fs.readFileSync(path.join(srcRoot, file), 'utf8');
  for (const { name, line } of findReferences(text)) {
    if (!seenNames.has(name)) errors.push(`src/${file}:${line}: refers to '${name}', which does not exist`);
  }
  const skillDir = /^skills\/[^/]+/.exec(file)?.[0];
  if (skillDir) {
    for (const link of findMissingResources(text, path.join(srcRoot, skillDir))) {
      errors.push(`src/${file}: missing file './${link}'`);
    }
  }
}

// Unused Capability type reference check
const _capCheck: Capability = 'read';
void _capCheck;

for (const w of warnings) log.warn(w);
for (const e of errors) log.error(e);

if (errors.length > 0) {
  log.error(`Validation failed with ${errors.length} error(s) and ${warnings.length} warning(s).`);
  process.exit(1);
}

log.ok(
  `Validated ${skills.length} skills, ${commands.length} commands, ${agents.length} agents, ${rules.length} rules, ${packs.length} packs, ${mcpServers.length} MCP servers (${warnings.length} warning(s)).`,
);
