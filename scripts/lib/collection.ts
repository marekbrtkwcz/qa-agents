import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import type {
  AgentEntry,
  AgentFrontmatter,
  BundleSpec,
  BundlesConfig,
  CommandEntry,
  CommandFrontmatter,
  McpServerConfig,
  McpServerEntry,
  PackageJson,
  PackEntry,
  PackManifest,
  RuleEntry,
  RuleFrontmatter,
  SkillEntry,
  SkillFrontmatter,
} from './types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const repoRoot = path.resolve(__dirname, '../..');
export const srcRoot = path.join(repoRoot, 'src');
export const skillsRoot = path.join(srcRoot, 'skills');
export const agentsRoot = path.join(srcRoot, 'agents');
export const commandsRoot = path.join(srcRoot, 'commands');
export const rulesRoot = path.join(srcRoot, 'rules');
export const packsRoot = path.join(srcRoot, 'packs');
export const mcpRoot = path.join(srcRoot, 'mcp');

export function rel(absPath: string): string {
  return path.relative(repoRoot, absPath).split(path.sep).join('/');
}

export function listFiles(dir: string, base = dir): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFiles(full, base));
    } else if (entry.isFile()) {
      results.push(path.relative(base, full).split(path.sep).join('/'));
    }
  }
  return results.sort();
}

export function parseFrontmatter<T>(raw: string): { data: T; body: string } {
  const normalized = raw.replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(normalized);
  if (!match) {
    throw new Error('Missing YAML frontmatter block (--- ... ---)');
  }
  const data = YAML.parse(match[1]) as T;
  if (!data || typeof data !== 'object') {
    throw new Error('Frontmatter must parse to a YAML object');
  }
  return { data, body: match[2].replace(/^\n+/, '') };
}

export function loadPackage(): PackageJson {
  return JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as PackageJson;
}

export function loadBundles(): BundlesConfig {
  const raw = fs.readFileSync(path.join(repoRoot, 'bundles.yaml'), 'utf8');
  return (YAML.parse(raw) ?? {}) as BundlesConfig;
}

export function listSkills(): SkillEntry[] {
  if (!fs.existsSync(skillsRoot)) return [];
  const folders = fs
    .readdirSync(skillsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  return folders.map((folder) => {
    const dir = path.join(skillsRoot, folder);
    const file = path.join(dir, 'SKILL.md');
    if (!fs.existsSync(file)) {
      return { folder, dir, file, exists: false, data: null, body: '', lineCount: 0 };
    }
    const raw = fs.readFileSync(file, 'utf8');
    const lineCount = raw.split('\n').length;
    try {
      const { data, body } = parseFrontmatter<SkillFrontmatter>(raw);
      return { folder, dir, file, exists: true, data, body, lineCount };
    } catch (err) {
      return {
        folder,
        dir,
        file,
        exists: true,
        data: null,
        body: '',
        lineCount,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });
}

export function listAgents(): AgentEntry[] {
  if (!fs.existsSync(agentsRoot)) return [];
  return fs
    .readdirSync(agentsRoot)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((fileName) => {
      const slug = fileName.replace(/\.md$/, '');
      const file = path.join(agentsRoot, fileName);
      const raw = fs.readFileSync(file, 'utf8');
      try {
        const { data, body } = parseFrontmatter<AgentFrontmatter>(raw);
        return { slug, file, data, body };
      } catch (err) {
        return {
          slug,
          file,
          data: null,
          body: '',
          error: err instanceof Error ? err.message : String(err),
        };
      }
    });
}

export function listCommands(): CommandEntry[] {
  if (!fs.existsSync(commandsRoot)) return [];
  return fs
    .readdirSync(commandsRoot)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((fileName) => {
      const slug = fileName.replace(/\.md$/, '');
      const file = path.join(commandsRoot, fileName);
      const raw = fs.readFileSync(file, 'utf8');
      try {
        const { data, body } = parseFrontmatter<CommandFrontmatter>(raw);
        return { slug, file, data, body };
      } catch (err) {
        return {
          slug,
          file,
          data: null,
          body: '',
          error: err instanceof Error ? err.message : String(err),
        };
      }
    });
}

export function listRules(): RuleEntry[] {
  if (!fs.existsSync(rulesRoot)) return [];
  return fs
    .readdirSync(rulesRoot)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((fileName) => {
      const slug = fileName.replace(/\.md$/, '');
      const file = path.join(rulesRoot, fileName);
      const raw = fs.readFileSync(file, 'utf8');
      try {
        const { data, body } = parseFrontmatter<RuleFrontmatter>(raw);
        return { slug, file, data, body };
      } catch (err) {
        return {
          slug,
          file,
          data: null,
          body: '',
          error: err instanceof Error ? err.message : String(err),
        };
      }
    });
}

export function listPacks(): PackEntry[] {
  if (!fs.existsSync(packsRoot)) return [];
  return fs
    .readdirSync(packsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
    .map((slug) => {
      const dir = path.join(packsRoot, slug);
      const manifestFile = path.join(dir, 'pack.yaml');
      const orchFile = path.join(dir, 'orchestrator.md');
      const guideFile = path.join(dir, 'GUIDE.md');
      try {
        if (!fs.existsSync(manifestFile)) throw new Error('Missing pack.yaml');
        if (!fs.existsSync(orchFile)) throw new Error('Missing orchestrator.md');
        const data = YAML.parse(fs.readFileSync(manifestFile, 'utf8')) as PackManifest;
        const orchestratorBody = fs.readFileSync(orchFile, 'utf8').replace(/\r\n/g, '\n');
        const guide = fs.existsSync(guideFile)
          ? fs.readFileSync(guideFile, 'utf8').replace(/\r\n/g, '\n')
          : null;
        return { slug, dir, data, orchestratorBody, guide };
      } catch (err) {
        return {
          slug,
          dir,
          data: null,
          orchestratorBody: '',
          guide: null,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    });
}

export function listMcpServers(): McpServerEntry[] {
  if (!fs.existsSync(mcpRoot)) return [];
  return fs
    .readdirSync(mcpRoot)
    .filter((f) => f.endsWith('.yaml') || f.endsWith('.yml'))
    .sort()
    .map((fileName) => {
      const slug = fileName.replace(/\.ya?ml$/, '');
      const file = path.join(mcpRoot, fileName);
      try {
        const data = YAML.parse(fs.readFileSync(file, 'utf8')) as McpServerConfig;
        return { slug, file, data };
      } catch (err) {
        return {
          slug,
          file,
          data: null,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    });
}

/** Every MCP server a bundle needs: its own plus those of its agents, commands, and packs. */
export function bundleMcpServers(spec: BundleSpec): McpServerConfig[] {
  const pick = <T extends { slug: string }>(entries: T[], names: string[] | undefined): T[] =>
    entries.filter((e) => names?.includes(e.slug));
  const names = new Set([
    ...(spec.mcp ?? []),
    ...pick(listAgents(), spec.agents).flatMap((a) => a.data?.mcp ?? []),
    ...pick(listCommands(), spec.commands).flatMap((c) => c.data?.mcp ?? []),
    ...pick(listPacks(), spec.packs).flatMap((p) => p.data?.mcp ?? []),
  ]);
  return listMcpServers()
    .filter((s) => names.has(s.slug))
    .map((s) => s.data!);
}
