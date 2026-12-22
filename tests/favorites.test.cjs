// Run from the repo with playwright-core and its Chromium installed:
// node --test tests/favorites.test.cjs  (or set KOI_BROWSER to Helium)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = mkdtempSync(join(tmpdir(), 'koi-links-'));
const url = pathToFileURL(join(root, 'Koi', 'index.html')).href;
const options = { executablePath: process.env.KOI_BROWSER };
const original = { title: 'News', url: 'https://news.test/' };
const docs = { title: 'Docs', url: 'https://docs.test/guide' };
let browser;

function install(links) {
  execFileSync('python', ['-c', `
import json, sys
from pathlib import Path
from koi import install
install(json.loads(sys.stdin.read()), Path(sys.argv[1]) / "Koi")
`, root], { input: JSON.stringify({ links }) });
}

before(async () => { browser = await chromium.launch(options); });
after(async () => {
  await browser?.close();
  rmSync(root, { recursive: true, force: true });
});

async function open(t, links = [original, docs]) {
  install(links);
  const context = await browser.newContext({ viewport: { width: 340, height: 480 } });
  t.after(() => context.close());
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(url);
  return page;
}

const button = (page, name) => page.getByRole('button', { name, exact: true });
const click = (page, name) => button(page, name).click();
const tab = (page, name) => page.getByRole('tab', { name, exact: true });
async function openFavorites(page) {
  await click(page, 'Koi settings');
  await tab(page, 'Favorite links').click();
}
const linksOf = page => page.getByRole('link').evaluateAll(nodes =>
  nodes.map(a => ({ title: a.title, url: a.href })));

async function save(page, title, address) {
  await page.getByLabel('Title', { exact: true }).fill(title);
  await page.getByLabel('Web address', { exact: true }).fill(address);
  await click(page, 'Save link');
}

test('one settings button opens both panels and keeps drafts while switching tabs', async t => {
  const page = await open(t);
  assert.equal(await page.locator('body > button').count(), 2);
  assert.equal(await page.locator('body > button[aria-haspopup="dialog"]').count(), 1);
  await click(page, 'Koi settings');
  const dialog = page.getByRole('dialog', { name: 'Koi settings' });
  const greeting = tab(page, 'Greeting');
  const favorites = tab(page, 'Favorite links');
  assert.equal(await greeting.getAttribute('aria-selected'), 'true');
  await page.getByLabel('My own lines').check();
  await page.locator('textarea').fill('Hello, {name}!');
  await greeting.press('ArrowRight');
  assert.equal(await favorites.getAttribute('aria-selected'), 'true');
  assert.ok(await favorites.evaluate(el => el === document.activeElement));
  assert.equal(await dialog.getByRole('tabpanel').count(), 1);
  await click(page, 'Add link');
  await page.getByLabel('Title', { exact: true }).fill('Draft');
  await favorites.press('ArrowLeft');
  assert.equal(await page.locator('textarea').inputValue(), 'Hello, {name}!');
  await favorites.click();
  assert.equal(await page.getByLabel('Title', { exact: true }).inputValue(), 'Draft');
  await click(page, 'Cancel');
  await greeting.click();
  await click(page, 'Save');
  assert.equal(await page.locator('h1').innerText(), 'Hello, friend!');
  await openFavorites(page);
  await click(page, 'Edit News');
  await page.keyboard.press('Escape');
  assert.ok(await button(page, 'Koi settings').evaluate(el => el === document.activeElement));
  await openFavorites(page);
  assert.ok(await button(page, 'Add link').isVisible());
});

test('URL validation rejects credentials, malformed addresses and non-web schemes', async t => {
  const page = await open(t);
  const actual = await page.evaluate(() => [
    null, '', 'file:///test', 'javascript:alert(1)', 'data:text/html,hi', '//site.test',
    'https:foo', 'https:///bad', 'https://a:b@site.test', 'https://x\\y', 'https://a b',
    'https://a.test/' + 'x'.repeat(2048), ' HTTP://SITE.TEST:80 ', 'https://Docs.test/x?q=1#hey',
  ].map(value => window.favoriteURL(value)));
  assert.deepEqual(actual, [...Array(12).fill(null), 'http://site.test/', 'https://docs.test/x?q=1#hey']);
});

test('local edits take precedence; invalid records and duplicate imports are harmless', async t => {
  const page = await open(t);
  const result = await page.evaluate(({ original, docs }) => {
    const changes = {
      items: [{ ...docs, title: 'Edited' }, null, { url: 'javascript:bad' }, docs],
      hidden: [original.url],
    };
    const imported = [original, docs, { title: 'New', url: 'https://new.test/' }];
    return [window.mergeFavorites(imported, changes), window.mergeFavorites(imported, null)]
      .map(rows => rows.map(row => row.title));
  }, { original, docs });
  assert.deepEqual(result, [['Edited', 'New'], ['News', 'Docs', 'New']]);
});

test('reuse cached icons only for matching URLs and fall back on a broken image', async t => {
  const icon = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const page = await open(t, [{ ...original, icon }, { ...docs, icon: 'broken' }]);
  await page.locator('nav a[title="Docs"] svg').waitFor();
  await openFavorites(page);
  await click(page, 'Edit News');
  await save(page, 'Daily', original.url);
  await click(page, 'Done');
  assert.equal(await page.locator('nav img').getAttribute('src'), `data:image/png;base64,${icon}`);
  await openFavorites(page);
  await click(page, 'Edit Daily');
  await save(page, 'Daily', 'https://other.test/');
  await click(page, 'Done');
  await page.locator('nav a[title="Daily"] svg').waitFor();
});

test('add, edit and remove favorites on a small screen without network access', async t => {
  const page = await open(t, []);
  const requests = [];
  await page.route(/^https?:/, route => {
    requests.push(route.request().url());
    return route.abort();
  });
  await openFavorites(page);
  await click(page, 'Add link');
  for (const address of ['', 'javascript:alert(1)', 'ftp://bad.test', 'https://me:pw@site.test']) {
    await save(page, 'Site', address);
    assert.match(await page.getByRole('alert').innerText(), /https:\/\//);
  }
  await save(page, '  ', docs.url);
  assert.match(await page.getByRole('alert').innerText(), /title/i);
  await save(page, '<b>Site</b>', 'https://site.test');
  assert.equal(await page.locator('nav a svg').count(), 1);
  assert.equal(await page.locator('dialog b').count(), 0);
  await click(page, 'Add link');
  await save(page, 'Copy', 'https://SITE.test:443/');
  assert.match(await page.getByRole('alert').innerText(), /already/i);
  await click(page, 'Cancel');
  await click(page, 'Edit <b>Site</b>');
  await save(page, docs.title, docs.url);
  await click(page, 'Done');
  await page.reload();
  assert.deepEqual(await linksOf(page), [docs]);
  await openFavorites(page);
  await click(page, 'Edit Docs');
  await click(page, 'Remove');
  assert.ok(await page.getByRole('dialog').evaluate(d => d.scrollWidth <= d.clientWidth));
  await click(page, 'Remove link');
  await page.keyboard.press('Escape');
  await page.reload();
  assert.deepEqual(await linksOf(page), []);
  assert.deepEqual(requests, []);
});

test('edited and hidden imports survive helper updates and a browser restart', async () => {
  install([original, docs]);
  const launch = () => chromium.launchPersistentContext(join(root, 'profile'), options);
  const first = await launch();
  try {
    const page = await first.newPage();
    page.setDefaultTimeout(4000);
    await page.goto(url);
    await openFavorites(page);
    await click(page, 'Edit News');
    await save(page, 'Copy', docs.url);
    assert.match(await page.getByRole('alert').innerText(), /already/i);
    await save(page, 'Local', 'https://local.test');
    await click(page, 'Edit Docs');
    await click(page, 'Remove');
    await click(page, 'Remove link');
  } finally {
    await first.close();
  }
  const fresh = { title: 'Fresh', url: 'https://fresh.test/' };
  install([original, docs, fresh]);
  const second = await launch();
  try {
    const page = await second.newPage();
    await page.goto(url);
    assert.deepEqual(await linksOf(page), [{ title: 'Local', url: 'https://local.test/' }, fresh]);
    assert.deepEqual(await page.evaluate(() => JSON.parse(document.querySelector('#profile').textContent).links),
      [original, docs, fresh]);
  } finally {
    await second.close();
  }
});

test('bad storage is ignored; failed saves leave visible links unchanged', async t => {
  const page = await open(t);
  await page.evaluate(() => localStorage.setItem('koi.favorites', '{'));
  await page.reload();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('full'); }; });
  await openFavorites(page);
  await click(page, 'Add link');
  await save(page, 'Local', 'https://local.test');
  assert.match(await page.getByRole('alert').innerText(), /save/i);
  assert.deepEqual(await linksOf(page), [original, docs]);
});

test('a second tab cannot silently overwrite another edit', async t => {
  const first = await open(t);
  const second = await first.context().newPage();
  second.setDefaultTimeout(4000);
  await second.goto(url);
  for (const page of [first, second]) {
    await openFavorites(page);
    await click(page, 'Edit News');
  }
  await save(first, 'Changed', original.url);
  await save(second, 'Old tab', original.url);
  assert.match(await second.getByRole('alert').innerText(), /another tab/);
  await click(second, 'Cancel');
  await click(second, 'Edit Changed');
  await click(second, 'Remove');
  await click(second, 'Cancel');
  await click(second, 'Cancel');
  await click(second, 'Done');
  assert.deepEqual(await linksOf(second), [{ ...original, title: 'Changed' }, docs]);
});
