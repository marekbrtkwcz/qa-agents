#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { listFiles, loadBundles, repoRoot } from './lib/collection.ts';
import { createLogger } from './lib/log.ts';
import { ALL_HOSTS, type HostId } from './lib/types.ts';

const log = createLogger('qa-agents');
const MARKER_START = '<!-- qa-agents:start -->';
const MARKER_END = '<!-- qa-agents:end -->';

function printUsage(): void {
  console.log(`
qa-agents — Local multi-tool test automation toolkit installer

Usage:
  qa-agents list
  qa-agents install --tools <list|all> --bundles <list|all> [--target <dir> | --global] [--dry-run]

Tools:
  ${ALL_HOSTS.join(', ')} (or "all")

Options:
  --tools <csv|all>     Comma-separated target tools (required for install)
  --bundles <csv|all>   Comma-separated bundles to install (default: all)
  --target <dir>        Target project directory (default: current working directory)
  --global              Install into user global config directories (~/)
  --dry-run             Show planned file writes without modifying disk
  -h, --help            Show this help message
`);
}

function parseArgs(argv: string[]): {
  command: string;
  flags: Record<string, string | boolean>;
} {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
    return { command: 'help', flags: {} };
  }
  const command = args[0].startsWith('-') ? 'install' : args[0];
  const startIdx = args[0].startsWith('-') ? 0 : 1;
  const flags: Record<string, string | boolean> = {};

  for (let i = startIdx; i < args.length; i++) {
    const arg = args[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = args[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return { command, flags };
}

function resolveCsv(raw: string | boolean | undefined, allowed: readonly string[], label: string): string[] {
  if (!raw || raw === true || raw === 'all') return [...allowed];
  const items = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const item of items) {
    if (!allowed.includes(item)) {
      log.error(`Unknown ${label}: '${item}'. Available: ${allowed.join(', ')}`);
      process.exit(1);
    }
  }
  return [...new Set(items)];
}

function mergeAgentsMd(existing: string | null, incomingSection: string): string {
  const block = `${MARKER_START}\n${incomingSection.trim()}\n${MARKER_END}\n`;
  if (!existing) return block;
  const startIdx = existing.indexOf(MARKER_START);
  const endIdx = existing.indexOf(MARKER_END);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = existing.slice(0, startIdx);
    const after = existing.slice(endIdx + MARKER_END.length).replace(/^\n/, '');
    return `${before}${block}${after}`;
  }
  const sep = existing.endsWith('\n') ? '\n' : '\n\n';
  return `${existing}${sep}${block}`;
}

function mapGlobalDest(host: HostId, relFile: string): string | null {
  const home = os.homedir();
  if (relFile === 'AGENTS.md') {
    if (host === 'vibe') return path.join(home, '.vibe', 'AGENTS.md');
    if (host === 'opencode') return path.join(home, '.config', 'opencode', 'AGENTS.md');
    if (host === 'antigravity') return path.join(home, '.gemini', 'config', 'AGENTS.md');
    if (host === 'codex') return path.join(home, '.agents', 'AGENTS.md');
    return null;
  }
  switch (host) {
    case 'copilot':
      return path.join(home, '.copilot', relFile.replace(/^\.github\//, ''));
    case 'claude':
      return path.join(home, relFile);
    case 'codex':
      return path.join(home, relFile);
    case 'antigravity':
      return path.join(home, '.gemini', 'config', relFile.replace(/^\.agents\//, ''));
    case 'vibe':
      return path.join(home, relFile);
    case 'opencode':
      return path.join(home, '.config', 'opencode', relFile.replace(/^\.opencode\//, ''));
  }
}

function main(): void {
  const { command, flags } = parseArgs(process.argv);
  const bundles = loadBundles();
  const bundleNames = Object.keys(bundles);

  if (command === 'help') {
    printUsage();
    return;
  }

  if (command === 'list') {
    log.intro('Available bundles');
    for (const [name, spec] of Object.entries(bundles)) {
      console.log(`  ${spec.icon ?? '📦'} ${name.padEnd(20)} ${spec.description}`);
    }
    log.intro('Supported tools');
    console.log(`  ${ALL_HOSTS.join(', ')}\n`);
    return;
  }

  if (command !== 'install') {
    log.error(`Unknown command '${command}'.`);
    printUsage();
    process.exit(1);
  }

  if (!flags.tools) {
    log.error('Missing required --tools flag (e.g. --tools claude,opencode or --tools all).');
    process.exit(1);
  }

  const selectedTools = resolveCsv(flags.tools, ALL_HOSTS, 'tool') as HostId[];
  const selectedBundles = resolveCsv(flags.bundles ?? 'all', bundleNames, 'bundle');
  const isGlobal = flags.global === true;
  const dryRun = flags['dry-run'] === true;
  const targetDir = typeof flags.target === 'string' ? path.resolve(flags.target) : process.cwd();

  log.intro(
    `${dryRun ? '[DRY RUN] ' : ''}Installing bundles [${selectedBundles.join(', ')}] for tools [${selectedTools.join(', ')}] -> ${isGlobal ? 'global (~)' : targetDir}`,
  );

  // Collect AGENTS.md fragments per destination path so multiple bundles merge cleanly
  const agentsMdBlocks = new Map<string, string[]>();
  const fileWrites = new Map<string, Buffer>();

  for (const host of selectedTools) {
    for (const bundle of selectedBundles) {
      const srcDir = path.join(repoRoot, 'targets', host, bundle);
      if (!fs.existsSync(srcDir)) {
        log.error(`Missing built target '${srcDir}'. Run \`npm run build\` inside qa-agents first.`);
        process.exit(1);
      }
      for (const relFile of listFiles(srcDir)) {
        const absSrc = path.join(srcDir, relFile);
        const absDest = isGlobal ? mapGlobalDest(host, relFile) : path.join(targetDir, relFile);
        if (!absDest) continue;

        if (relFile === 'AGENTS.md') {
          const content = fs.readFileSync(absSrc, 'utf8').trim();
          const list = agentsMdBlocks.get(absDest) ?? [];
          if (!list.includes(content)) list.push(content);
          agentsMdBlocks.set(absDest, list);
        } else {
          fileWrites.set(absDest, fs.readFileSync(absSrc));
        }
      }
    }
  }

  let written = 0;
  for (const [dest, buf] of fileWrites) {
    if (dryRun) {
      log.info(`write ${dest}`);
    } else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, buf);
    }
    written++;
  }

  for (const [dest, blocks] of agentsMdBlocks) {
    const existing = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : null;
    const merged = mergeAgentsMd(existing, blocks.join('\n\n'));
    if (dryRun) {
      log.info(`merge ${dest} (${blocks.length} rule index section(s))`);
    } else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, merged);
    }
    written++;
  }

  log.ok(`${dryRun ? 'Would write' : 'Installed'} ${written} file(s).`);
}

main();
