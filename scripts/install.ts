#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { loadBundles } from './lib/collection.ts';
import {
  applyPlan,
  InstallError,
  inspectStatus,
  installedSelection,
  MANIFEST_PATH,
  mcpHints,
  planChanges,
  runDoctor,
  type Selection,
} from './lib/installer.ts';
import { createLogger } from './lib/log.ts';
import { ALL_HOSTS, type HostId } from './lib/types.ts';

const log = createLogger('qa-agents');

function printUsage(): void {
  console.log(`
qa-agents — Local multi-tool test automation toolkit installer

Usage:
  qa-agents list
  qa-agents status [--target <dir> | --global]
  qa-agents doctor
  qa-agents install --tools <list|all> [--bundles <list|all>] [--target <dir> | --global] [--dry-run] [--force]
  qa-agents uninstall [--tools <list|all>] [--bundles <list|all>] [--target <dir> | --global] [--dry-run] [--force]

Tools:
  ${ALL_HOSTS.join(', ')} (or "all")

Options:
  --tools <csv|all>     Comma-separated tools (required for install; uninstall default: all)
  --bundles <csv|all>   Comma-separated bundles (default: all)
  --target <dir>        Target project directory (default: current working directory)
  --global              Use the user config directories (~/) instead of a project
  --dry-run             Show planned changes without modifying disk
  --force               Overwrite or delete files that were changed by hand
  -h, --help            Show this help message

Installing again adds to what is already installed and updates it.
Installed files are recorded in ${MANIFEST_PATH}.
`);
}

function parseCli() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        tools: { type: 'string' },
        bundles: { type: 'string' },
        target: { type: 'string' },
        global: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        force: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
  } catch (err) {
    throw new InstallError((err as Error).message);
  }
}

function resolveCsv<T extends string>(raw: string, allowed: readonly T[], label: string): T[] {
  if (raw.trim() === 'all') return [...allowed];
  const items = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (items.length === 0) throw new InstallError(`No ${label} given. Available: ${allowed.join(', ')}, all`);
  for (const item of items) {
    if (!(allowed as readonly string[]).includes(item)) {
      throw new InstallError(`Unknown ${label}: '${item}'. Available: ${allowed.join(', ')}`);
    }
  }
  return allowed.filter((a) => items.includes(a));
}

function changeSelection(current: Selection, tools: HostId[], bundles: string[], add: boolean): Selection {
  const result: Selection = {};
  for (const host of ALL_HOSTS) {
    const had = current[host] ?? [];
    const names = !tools.includes(host)
      ? had
      : add
        ? Object.keys(loadBundles()).filter((b) => had.includes(b) || bundles.includes(b))
        : had.filter((b) => !bundles.includes(b));
    if (names.length) result[host] = names;
  }
  return result;
}

function main(): void {
  const { values: flags, positionals } = parseCli();
  if (flags.help || process.argv.length <= 2) {
    printUsage();
    return;
  }

  const [command = 'install', ...extra] = positionals;
  if (extra.length) throw new InstallError(`Unexpected argument '${extra[0]}'.`);
  const bundles = loadBundles();

  if (command === 'list') {
    log.intro('Available bundles');
    for (const [name, spec] of Object.entries(bundles)) {
      console.log(`  ${spec.icon ?? '📦'} ${name.padEnd(20)} ${spec.description}`);
    }
    log.intro('Supported tools');
    console.log(`  ${ALL_HOSTS.join(', ')}\n`);
    return;
  }

  if (command === 'doctor') {
    log.intro('Environment check');
    const checks = runDoctor();
    let hasFailure = false;
    for (const check of checks) {
      if (check.status === 'ok') log.ok(`${check.name}: ${check.detail}`);
      else if (check.status === 'warn') log.warn(`${check.name}: ${check.detail}`);
      else {
        log.error(`${check.name}: ${check.detail}`);
        hasFailure = true;
      }
    }
    if (hasFailure) process.exitCode = 1;
    return;
  }

  if (command === 'status') {
    if (flags.global && flags.target !== undefined) {
      throw new InstallError('Use either --global or --target, not both.');
    }
    if (flags.target !== undefined && !flags.target.trim()) throw new InstallError('--target must not be empty.');
    const isGlobal = flags.global ?? false;
    const root = isGlobal ? os.homedir() : path.resolve(flags.target ?? '.');
    if (!isGlobal && root === os.homedir()) {
      throw new InstallError('The target is your home directory. Use --global to inspect it.');
    }
    log.intro(`Installation status (${isGlobal ? 'global (~)' : root})`);
    const status = inspectStatus(root);
    if (!status) {
      log.info(`Nothing installed: no ${MANIFEST_PATH} found there.`);
      return;
    }
    log.info(`Toolkit version: ${status.version}`);
    for (const host of ALL_HOSTS) {
      const names = status.installed[host];
      if (names?.length) log.info(`${host.padEnd(12)} ${names.join(', ')}`);
    }
    log.info(`Managed files: ${status.totalFiles}`);
    if (status.managedAgentsMd.length) log.info(`Managed AGENTS.md: ${status.managedAgentsMd.join(', ')}`);
    for (const [file, serverNames] of Object.entries(status.managedMcp)) {
      log.info(`Managed MCP (${file}): ${serverNames.join(', ')}`);
    }
    for (const file of status.modifiedFiles) log.warn(`modified by hand: ${file}`);
    for (const file of status.missingFiles) log.warn(`missing on disk: ${file}`);
    if (!status.modifiedFiles.length && !status.missingFiles.length) log.ok('All managed files match the manifest.');
    return;
  }

  if (command !== 'install' && command !== 'uninstall') {
    throw new InstallError(`Unknown command '${command}'. Run \`qa-agents --help\`.`);
  }

  const installing = command === 'install';
  if (installing && flags.tools === undefined) {
    throw new InstallError('Missing required --tools flag (e.g. --tools claude,opencode or --tools all).');
  }
  if (flags.global && flags.target !== undefined) {
    throw new InstallError('Use either --global or --target, not both.');
  }
  if (flags.target !== undefined && !flags.target.trim()) throw new InstallError('--target must not be empty.');

  const tools = resolveCsv(flags.tools ?? 'all', ALL_HOSTS, 'tool');
  const bundleNames = resolveCsv(flags.bundles ?? 'all', Object.keys(bundles), 'bundle');
  const isGlobal = flags.global ?? false;
  const dryRun = flags['dry-run'] ?? false;
  const root = isGlobal ? os.homedir() : path.resolve(flags.target ?? '.');
  if (!isGlobal && root === os.homedir()) {
    throw new InstallError('The target is your home directory. Use --global to install there.');
  }

  log.intro(
    `${dryRun ? '[DRY RUN] ' : ''}${installing ? 'Installing' : 'Uninstalling'} bundles [${bundleNames.join(', ')}] for tools [${tools.join(', ')}] ${installing ? '->' : 'from'} ${isGlobal ? 'global (~)' : root}`,
  );
  if (!installing && !fs.existsSync(path.join(root, MANIFEST_PATH))) {
    log.info(`Nothing to uninstall: no ${MANIFEST_PATH} found there.`);
    return;
  }

  const selection = changeSelection(installedSelection(root), tools, bundleNames, installing);
  const plan = planChanges(root, selection, { isGlobal, force: flags.force ?? false });

  if (dryRun) {
    for (const file of plan.deletes) log.info(`delete ${path.join(root, file)}`);
    for (const file of plan.writes.keys()) log.info(`write ${path.join(root, file)}`);
  } else {
    applyPlan(root, plan);
  }
  for (const warning of plan.warnings) log.warn(warning);
  log.ok(
    `${dryRun ? 'Would write' : 'Wrote'} ${plan.writes.size} file(s), ${dryRun ? 'would delete' : 'deleted'} ${plan.deletes.length}.`,
  );

  const hints = installing && !dryRun ? mcpHints(tools, bundleNames, isGlobal) : [];
  if (hints.length) {
    log.intro('Finish the MCP setup by hand');
    for (const hint of hints) log.info(hint);
  }
}

try {
  main();
} catch (err) {
  if (!(err instanceof InstallError)) throw err;
  log.error(err.message);
  process.exitCode = 1;
}
