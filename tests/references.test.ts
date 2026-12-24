import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findMissingResources, findReferences } from '../scripts/lib/references.ts';

const names = (text: string): string[] => findReferences(text).map((r) => r.name);

test('should find skill, agent, and command references', () => {
  assert.deepEqual(names('## Related Skills\n\n- `code-review` - when'), ['code-review']);
  assert.deepEqual(names('Use the `fix-tests` command.'), ['fix-tests']);
  assert.deepEqual(names('run `/plan-api-tests`'), ['plan-api-tests']);
  assert.deepEqual(names('see `designing-test-data` |'), ['designing-test-data']);
  assert.deepEqual(names("description: 'Audits. For x, use other-skill.'"), ['other-skill']);
});

test('should ignore terms that are not references', () => {
  assert.deepEqual(names('Use `ramping-vus`, `playwright-report`, or `a11y-smoke`.'), []);
  assert.deepEqual(names('## Related Skills\n## Tags\n- `a11y-smoke`'), []);
});

test('should report missing resource files', () => {
  assert.deepEqual(findMissingResources('see `./resources/nope.md`.', import.meta.dirname), ['resources/nope.md']);
});
