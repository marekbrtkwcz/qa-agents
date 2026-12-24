import fs from 'node:fs';
import path from 'node:path';

const NAME = '[a-z0-9]+(?:-[a-z0-9]+)+';
/** Backticked terms that look like a skill name but are not one (k6 executors). */
const NOT_SKILLS = new Set(['ramping-vus', 'ramping-arrival-rate']);

/**
 * Names in `text` that are clearly meant as a skill, agent, or command: list items under
 * "Related Skills", `name` next to one of those words, `/slash-names`, gerund-style `testing-x` names,
 * and "use some-name" in a frontmatter description.
 */
export function findReferences(text: string): Array<{ name: string; line: number }> {
  const found: Array<{ name: string; line: number }> = [];
  let related = false;
  text.split('\n').forEach((content, index) => {
    if (/^#+ /.test(content)) related = /^#+ Related Skills\b/i.test(content);
    const names = new Set<string>();
    const collect = (pattern: string): void => {
      for (const match of content.matchAll(new RegExp(pattern, 'g'))) names.add(match[1]);
    };
    if (related) collect(`^- \`(${NAME})\``);
    collect(`\`/?(${NAME})\` (?:skill|agent|command)\\b`);
    collect(`\\b(?:skill|agent|command) \`/?(${NAME})\``);
    collect(`\`/(${NAME})\``);
    collect('`([a-z]+ing-[a-z0-9-]*[a-z0-9])`');
    if (content.startsWith('description:')) collect(`\\b[Uu]se (${NAME})\\b`);
    for (const name of names) if (!NOT_SKILLS.has(name)) found.push({ name, line: index + 1 });
  });
  return found;
}

/** `./resources/...` files mentioned in a skill that do not exist. */
export function findMissingResources(text: string, skillDir: string): string[] {
  const links = new Set([...text.matchAll(/\.\/(resources\/[\w./-]*\w)/g)].map((m) => m[1]));
  return [...links].filter((link) => !fs.existsSync(path.join(skillDir, link)));
}
