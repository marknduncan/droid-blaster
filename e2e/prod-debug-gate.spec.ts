import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

test('production bundle compiles DEBUG off', async () => {
  const dir = path.join(process.cwd(), 'dist/assets');
  const file = fs.readdirSync(dir).find((name) => name.startsWith('index-') && name.endsWith('.js'));
  expect(file).toBeTruthy();
  const source = fs.readFileSync(path.join(dir, file!), 'utf8');
  // Menu id must not be pushed under a truthy gate.
  expect(source).not.toMatch(/!0&&\w+\.push\(\{id:`debug`/);
  expect(source).not.toMatch(/!0&&\w+\.push\(\{id:`boss`/);
  // If the strings remain, they must be behind an explicit false gate.
  if (source.includes('SKIP TO BOSS')) {
    expect(source).toMatch(/!1&&\w+\.push\(\{id:`boss`/);
  }
});
