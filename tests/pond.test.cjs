const { test } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

test('the standalone pond opens offline and respects reduced motion', async t => {
  const browser = await chromium.launch({ executablePath: process.env.KOI_BROWSER });
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' });
  page.setDefaultTimeout(5000);
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });

  await page.goto(pathToFileURL(join(__dirname, '..', 'index.html')).href);
  await page.getByRole('heading', { level: 1, name: /\S/ }).waitFor();
  assert.ok(await page.getByRole('searchbox').isVisible());
  await page.getByRole('button', { name: 'Play animation' }).click();
  await page.getByRole('button', { name: 'Pause animation' }).click();
  await page.getByRole('button', { name: /settings/i }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Just the time of day').check();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await page.reload();
  await page.getByRole('heading', { level: 1, name: /^Good (night|morning|afternoon|evening)\.$/ }).waitFor();
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
});
