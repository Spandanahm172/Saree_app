// The README explains every code file. This fails when a new one isn't listed there.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const readme = readFileSync(new URL('README.md', root), 'utf8');

const codeFiles = (folder) =>
  readdirSync(new URL(`${folder}/`, root), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === '__pycache__' ? [] : codeFiles(path);
    return /\.(js|py)$/.test(entry.name) && entry.name !== '__init__.py' ? [path] : [];
  });

test('README lists every code file', () => {
  const missing = ['src', 'backend', 'test']
    .flatMap(codeFiles)
    .filter((path) => !path.startsWith('backend/.venv/') && !readme.includes(`\`${path}\``));
  assert.deepEqual(missing, [], 'Add these files to the README');
});
