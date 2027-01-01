import { readFileSync } from 'node:fs';
import { APP_STORE_ID } from '@tatamap/shared';
import { expect, it } from 'vitest';

it('index.html has the Smart App Banner of the published app', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  expect(html).toContain(`<meta name="apple-itunes-app" content="app-id=${APP_STORE_ID}" />`);
});
