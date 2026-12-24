export type Capability =
  | 'read'
  | 'search'
  | 'edit'
  | 'execute'
  | 'web'
  | 'agent'
  | 'todo'
  | 'ide';

export type HostId =
  | 'copilot'
  | 'claude'
  | 'codex'
  | 'antigravity'
  | 'vibe'
  | 'opencode';

export const ALL_HOSTS: readonly HostId[] = [
  'copilot',
  'claude',
  'codex',
  'antigravity',
  'vibe',
  'opencode',
] as const;

export interface PackageJson {
  name: string;
  version: string;
  description: string;
  license: string;
  author?: string;
  repository?: { url?: string } | string;
}

export interface BundleSpec {
  icon?: string;
  description: string;
  skills?: string[];
  commands?: string[];
  agents?: string[];
  rules?: string[];
  packs?: string[];
  mcp?: string[];
}

export type BundlesConfig = Record<string, BundleSpec>;

export interface SkillFrontmatter {
  name: string;
  description: string;
  license?: string;
  compatibility?: string;
  metadata?: Record<string, unknown>;
  'allowed-tools'?: string | string[];
  'argument-hint'?: string;
  'user-invocable'?: boolean;
}

export interface SkillEntry {
  folder: string;
  dir: string;
  file: string;
  exists: boolean;
  data: SkillFrontmatter | null;
  body: string;
  lineCount: number;
  error?: string;
}

export interface AgentFrontmatter {
  name: string;
  title?: string;
  description: string;
  capabilities: Capability[];
  mcp?: string[];
}

export interface AgentEntry {
  slug: string;
  file: string;
  data: AgentFrontmatter | null;
  body: string;
  error?: string;
}

export interface CommandFrontmatter {
  name: string;
  title?: string;
  description: string;
  agent?: string;
  mcp?: string[];
  inputs?: Record<string, string>;
}

export interface CommandEntry {
  slug: string;
  file: string;
  data: CommandFrontmatter | null;
  body: string;
  error?: string;
}

export interface RuleFrontmatter {
  description: string;
  applyTo: string[];
}

export interface RuleEntry {
  slug: string;
  file: string;
  data: RuleFrontmatter | null;
  body: string;
  error?: string;
}

export interface PackManifest {
  title: string;
  description: string;
  orchestrator: string;
  agents: string[];
  mcp?: string[];
}

export interface PackEntry {
  slug: string;
  dir: string;
  data: PackManifest | null;
  orchestratorBody: string;
  guide: string | null;
  error?: string;
}

export interface McpServerConfig {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

export interface McpServerEntry {
  slug: string;
  file: string;
  data: McpServerConfig | null;
  error?: string;
}
