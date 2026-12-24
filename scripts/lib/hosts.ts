import YAML from 'yaml';
import type {
  AgentEntry,
  Capability,
  CommandEntry,
  McpServerConfig,
  PackEntry,
  RuleEntry,
} from './types.ts';

export const CAPABILITIES: Record<
  Capability,
  { copilot: string[]; claude: string[]; vibeAllow: string[] }
> = {
  read: { copilot: ['read'], claude: ['Read'], vibeAllow: ['read_file'] },
  search: { copilot: ['search'], claude: ['Grep', 'Glob'], vibeAllow: ['grep'] },
  edit: { copilot: ['edit'], claude: ['Edit', 'Write'], vibeAllow: ['write_file', 'edit'] },
  execute: { copilot: ['execute'], claude: ['Bash'], vibeAllow: ['bash'] },
  web: { copilot: ['web'], claude: ['WebFetch', 'WebSearch'], vibeAllow: [] },
  agent: { copilot: ['agent'], claude: ['Agent'], vibeAllow: ['task'] },
  todo: { copilot: ['todo'], claude: ['TodoWrite'], vibeAllow: ['todo'] },
  ide: { copilot: ['vscode'], claude: [], vibeAllow: [] },
};

export const CONTEXT_PLACEHOLDERS: Record<string, string> = {
  selection: 'the code the user selected or pasted',
  file: 'the file the user is working on',
};

function frontmatter(fields: Record<string, unknown>, body: string): string {
  return `---\n${YAML.stringify(fields, { lineWidth: 0 })}---\n\n${body.endsWith('\n') ? body : `${body}\n`}`;
}

export function codexAgentName(name: string): string {
  return name.replace(/-/g, '_');
}

function tomlMultiline(text: string): string {
  return text.includes("'''") ? JSON.stringify(text) : `'''\n${text}'''`;
}

// 1. GitHub Copilot
export function copilotAgent(agent: AgentEntry): string {
  const data = agent.data!;
  const tools = [
    ...data.capabilities.flatMap((cap) => CAPABILITIES[cap].copilot),
    ...(data.mcp ?? []).map((server) => `${server}/*`),
  ];
  const fields: Record<string, unknown> = {
    name: data.name,
    description: data.description,
    tools,
  };
  return frontmatter(fields, agent.body);
}

export function copilotRule(rule: RuleEntry): string {
  const data = rule.data!;
  return frontmatter(
    {
      description: data.description,
      applyTo: data.applyTo.join(','),
    },
    rule.body,
  );
}

// 2. Claude Code
/**
 * Pass `pluginName` for agents shipped in a plugin: Claude Code scopes the plugin's own MCP servers.
 * The plain name stays listed for users who configured the same server themselves.
 */
export function claudeAgent(agent: AgentEntry, pluginName?: string): string {
  const data = agent.data!;
  const tools = [
    ...data.capabilities.flatMap((cap) => CAPABILITIES[cap].claude),
    'Skill',
    ...(data.mcp ?? []).flatMap((server) => [
      `mcp__${server}__*`,
      ...(pluginName ? [`mcp__plugin_${pluginName}_${server}__*`] : []),
    ]),
  ];
  return frontmatter(
    {
      name: data.name,
      description: data.description,
      // A list, not a comma-separated string: Antigravity loads the same plugin file and needs one.
      tools,
    },
    agent.body,
  );
}

export function claudeRule(rule: RuleEntry): string {
  const data = rule.data!;
  return frontmatter({ paths: data.applyTo }, rule.body);
}

// 3. OpenAI Codex
export function codexAgent(agent: AgentEntry): string {
  const data = agent.data!;
  let instructions = agent.body.endsWith('\n') ? agent.body : `${agent.body}\n`;
  if (!data.capabilities.includes('edit')) {
    instructions += '\nDo not create, modify, or delete files. Report what should change instead.\n';
  }
  if (!data.capabilities.includes('execute')) {
    // Codex reads files through the shell, so turning shell_tool off would leave the agent blind.
    instructions += '\nUse the shell only to read and search files. Do not run tests, scripts, or other commands.\n';
  }
  const lines = [
    `name = ${JSON.stringify(codexAgentName(data.name))}`,
    `description = ${JSON.stringify(data.description)}`,
    `developer_instructions = ${tomlMultiline(instructions)}`,
  ];
  return `${lines.join('\n')}\n`;
}

export function commandOpenAiYaml(command: CommandEntry): string {
  const data = command.data!;
  return YAML.stringify(
    {
      interface: { display_name: data.title ?? data.name },
      policy: { allow_implicit_invocation: false },
    },
    { lineWidth: 0 },
  );
}

// 4. Mistral Vibe CLI
export function vibeAgentToml(agent: AgentEntry): string {
  const data = agent.data!;
  const allowEdit = data.capabilities.includes('edit');
  const allowExec = data.capabilities.includes('execute');
  const lines = [
    'schema_version = 1',
    'agent_type = "subagent"',
    `display_name = ${JSON.stringify(data.title ?? data.name)}`,
    `description = ${JSON.stringify(data.description)}`,
    `system_prompt_id = ${JSON.stringify(data.name)}`,
    '',
    '[tools.read_file]',
    'permission = "always"',
    '',
    '[tools.grep]',
    'permission = "always"',
    '',
    '[tools.write_file]',
    `permission = ${allowEdit ? '"ask"' : '"never"'}`,
    '',
    '[tools.edit]',
    `permission = ${allowEdit ? '"ask"' : '"never"'}`,
    '',
    '[tools.bash]',
    `permission = ${allowExec ? '"ask"' : '"never"'}`,
  ];
  return `${lines.join('\n')}\n`;
}

export function vibeAgentPrompt(agent: AgentEntry): string {
  let body = agent.body.endsWith('\n') ? agent.body : `${agent.body}\n`;
  if (!agent.data!.capabilities.includes('edit')) {
    body += '\nDo not create, modify, or delete files. Report findings instead.\n';
  }
  return body;
}

// 5. OpenCode
export function opencodeAgent(agent: AgentEntry): string {
  const data = agent.data!;
  const permissions: Array<{ action: string; resource: string; effect: string }> = [];
  if (!data.capabilities.includes('edit')) {
    permissions.push({ action: 'edit', resource: '*', effect: 'deny' });
  }
  if (!data.capabilities.includes('execute')) {
    permissions.push({ action: 'shell', resource: '*', effect: 'deny' });
  }
  const fields: Record<string, unknown> = {
    description: data.description,
    mode: 'subagent',
    ...(permissions.length ? { permissions } : {}),
  };
  return frontmatter(fields, agent.body);
}

export function opencodeCommand(command: CommandEntry): string {
  const data = command.data!;
  const fields: Record<string, unknown> = {
    description: data.description,
    ...(data.agent ? { agent: data.agent } : {}),
  };
  const body = expandPlaceholders(command.body);
  return frontmatter(fields, body);
}

// 6. Shared Skills / Commands / Rules Index / MCP
export function expandPlaceholders(body: string): string {
  return body.replace(/\{\{([A-Za-z]+)\}\}/g, (_, n: string) => CONTEXT_PLACEHOLDERS[n] ?? `<${n}>`);
}

export function commandSkill(command: CommandEntry): string {
  const data = command.data!;
  const inputs = data.inputs ?? {};
  const names = Object.keys(inputs);
  const fields: Record<string, unknown> = {
    name: data.name,
    description: data.description,
    'user-invocable': true,
    'disable-model-invocation': true,
  };
  if (names.length) {
    fields['argument-hint'] = names.map((n) => `[${n}]`).join(' ');
  }

  const out: string[] = [`# ${data.title ?? data.name}`, ''];
  if (names.length) {
    out.push(
      '## Inputs',
      '',
      'Extract these from the user message or conversation. Ask for any required inputs that are missing.',
      '',
      ...names.map((n) => `- \`${n}\`${inputs[n] ? `: ${inputs[n]}` : ''}`),
      '',
    );
  }
  if (data.agent) {
    out.push(
      '## Execution',
      '',
      `Delegate this task to the \`${data.agent}\` agent (\`${codexAgentName(data.agent)}\` in Codex). If that agent is not available in your tool, execute the steps below directly.`,
      '',
    );
  }
  return frontmatter(fields, `${out.join('\n')}\n${expandPlaceholders(command.body)}`);
}

export function agentAsSkill(agent: AgentEntry): string {
  const data = agent.data!;
  const fields: Record<string, unknown> = {
    name: data.name,
    description: data.description,
    'user-invocable': true,
  };
  return frontmatter(fields, `# ${data.title ?? data.name}\n\n${agent.body}`);
}

export function orchestratorSkill(pack: PackEntry, agents: AgentEntry[]): string {
  const data = pack.data!;
  const fields: Record<string, unknown> = {
    name: pack.slug,
    description: `${data.description} Coordinates the ${data.title} workflow across specialized agents.`,
    'user-invocable': true,
    'disable-model-invocation': true,
  };
  const rows = agents.map(
    (a) =>
      `| ${a.data!.title ?? a.data!.name} | \`${a.data!.name}\` | \`${codexAgentName(a.data!.name)}\` |`,
  );
  const header = [
    `# ${data.title}`,
    '',
    '## Orchestration Roster',
    '',
    'Coordinate the workflow below and delegate each stage to the matching specialist agent (or run the stage directly following its skill/instructions if subagents are unavailable):',
    '',
    '| Specialist | Agent Name (Claude / Copilot / OpenCode / Vibe) | Codex Name |',
    '| --- | --- | --- |',
    ...rows,
    '',
    '---',
    '',
  ].join('\n');
  return frontmatter(fields, `${header}${pack.orchestratorBody}`);
}

export function rulesIndexMarkdown(
  rules: RuleEntry[],
  rulesDir: string | ((slug: string) => string),
): string {
  const dirOf = typeof rulesDir === 'string' ? () => rulesDir : rulesDir;
  const rows = rules.map(
    ({ slug, data }) =>
      `| ${data!.applyTo.map((glob) => `\`${glob}\``).join('<br>')} | [${slug}](${dirOf(slug)}/${slug}.md) | ${data!.description.replace(/\|/g, '\\|')} |`,
  );
  return [
    '## QA Automation Rules',
    '',
    'Before creating or editing a file that matches a pattern below, read the linked rule file and follow it.',
    'Load a rule file only when a matching file is in scope.',
    '',
    '| Files | Rule | Scope |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}

export function consolidatedAgentsMd(rules: RuleEntry[]): string {
  const sections = rules.map(({ slug, data, body }) => {
    const globs = data!.applyTo.map((g) => `\`${g}\``).join(', ');
    return `## Rule: ${slug}\n\n**Applies to:** ${globs}\n\n${body.trim()}\n`;
  });
  return `# QA Automation Rules\n\n${sections.join('\n---\n\n')}`;
}

export function mcpConfigJson(servers: McpServerConfig[]): string {
  const mcpServers: Record<string, { command: string; args?: string[]; env?: Record<string, string> }> = {};
  for (const server of servers) {
    mcpServers[server.name] = {
      command: server.command,
      ...(server.args ? { args: server.args } : {}),
      ...(server.env ? { env: server.env } : {}),
    };
  }
  return `${JSON.stringify({ mcpServers }, null, 2)}\n`;
}

/** Agent Plugins 1.0 `mcp.json`, read by Codex, Copilot, and Antigravity: each server declares its transport. */
export function pluginMcpJson(servers: McpServerConfig[]): string {
  const mcpServers = Object.fromEntries(servers.map(({ name, ...spec }) => [name, { type: 'stdio', ...spec }]));
  return `${JSON.stringify({ $schema: 'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json', mcpServers }, null, 2)}\n`;
}

export function vibeMcpToml(servers: McpServerConfig[]): string {
  const blocks = servers.map((s) => {
    const args = JSON.stringify(s.args ?? []);
    return [
      '[[mcp_servers]]',
      `name = ${JSON.stringify(s.name)}`,
      'transport = "stdio"',
      `command = ${JSON.stringify(s.command)}`,
      `args = ${args}`,
    ].join('\n');
  });
  return `# Add to .vibe/config.toml or ~/.vibe/config.toml\n\n${blocks.join('\n\n')}\n`;
}

export function opencodeMcpJsonc(servers: McpServerConfig[]): string {
  const byName: Record<string, { type: string; command: string[]; environment?: Record<string, string> }> = {};
  for (const s of servers) {
    byName[s.name] = {
      type: 'local',
      command: [s.command, ...(s.args ?? [])],
      ...(s.env ? { environment: s.env } : {}),
    };
  }
  return `// Merge into opencode.jsonc\n${JSON.stringify({ mcp: { servers: byName } }, null, 2)}\n`;
}
