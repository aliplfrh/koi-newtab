// Run from the repo with playwright-core and its Chromium installed:
// node --test tests/backup.test.cjs  (or set KOI_BROWSER to Helium)
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const root = mkdtempSync(join(tmpdir(), 'koi-backup-'));
const link = { title: 'Guide', url: 'https://guide.test/?lang=en' };
const backup = {
  version: 1, name: 'Ana', links: [link],
  greeting: { mode: 'custom', lines: ['Welcome, {name}!'] }, paused: true,
};
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.KOI_BROWSER }); });
after(async () => {
  await browser?.close();
  rmSync(root, { recursive: true, force: true });
});

async function open(t, profile = {}) {
  const dir = mkdtempSync(join(root, 'pond-'));
  execFileSync('python', ['-c', `
import json, sys
from pathlib import Path
from koi import install
install(json.loads(sys.stdin.read()), Path(sys.argv[1]))
`, dir], { input: JSON.stringify(profile) });
  const page = await browser.newPage({ viewport: { width: 340, height: 480 }, reducedMotion: 'no-preference' });
  t.after(() => page.close());
  page.setDefaultTimeout(4000);
  await page.goto(pathToFileURL(join(dir, 'index.html')).href);
  await page.waitForFunction(() => document.querySelector('h1').textContent);
  return page;
}

const click = (page, name) => page.getByRole('button', { name, exact: true }).click();
const storage = page => page.evaluate(() => ({ ...localStorage }));
const file = text => ({ name: 'koi.json', mimeType: 'application/json', buffer: Buffer.from(text) });

async function backups(page) {
  await click(page, 'Greeting settings');
  await click(page, 'Backups');
}

async function choose(page, text) {
  const picker = page.waitForEvent('filechooser');
  await click(page, 'Import backup');
  await (await picker).setFiles(file(text));
}

async function download(page) {
  await page.evaluate(() => { window.showSaveFilePicker = undefined; });
  const pending = page.waitForEvent('download');
  await click(page, 'Export backup');
  const result = await pending;
  assert.match(result.suggestedFilename(), /\.json$/);
  return JSON.parse(readFileSync(await result.path(), 'utf8'));
}

test('version 1 accepts plain data only and rejects malformed or unsafe settings', async t => {
  const page = await open(t);
  const cases = [
    null, {}, { version: 2 }, { name: 1 }, { paused: 'false' }, { links: null },
    { greeting: { mode: 'bad', lines: [] } }, { greeting: { mode: 'custom', lines: [123] } },
    { greeting: { mode: 'plain', lines: ['x'.repeat(161)] } },
    { greeting: { mode: 'plain', lines: Array(41).fill('a') } },
    { links: [null] }, { links: [link, link] }, { links: [{ ...link, title: ' ' }] },
    ...['javascript:alert(1)', 'file:///bad', 'https://u:p@a.test', 'https://bad.test/?access_token=private',
      'http://bad.test/#id_token=secret', 'https://x.test/?key=private', 'https://x\\bad', 'invalid']
      .map(url => ({ links: [{ ...link, url }] })),
  ];
  const good = await page.evaluate(({ backup, cases }) => {
    const valid = value => {
      try { window.validateBackup(value); return true; } catch { return false; }
    };
    return [valid(backup), ...cases.map(change => valid(change && Object.keys(change).length
      ? { ...backup, ...change } : change))];
  }, { backup, cases });
  assert.deepEqual(good, [true, ...cases.map(() => false)]);
});

test('export copies only visible settings, then restores to a different profile after confirmation', async t => {
  const source = await open(t, {
    name: 'Ana', links: [{ ...link, icon: 'fake', private: 'hidden' }],
    search: { name: 'Private engine', template: 'https://search.test/?key=secret&q={searchTerms}' },
  });
  await source.evaluate(() => localStorage.setItem('unrelated', 'private'));
  await click(source, 'Pause animation');
  await click(source, 'Greeting settings');
  await source.getByLabel('My own lines').check();
  await source.locator('textarea').fill('Welcome, {name}!');
  await click(source, 'Save');
  await backups(source);
  const data = await download(source);
  assert.deepEqual(data, backup);

  const target = await open(t, { name: 'Sam', links: [{ title: 'Other', url: 'https://other.test' }] });
  await target.evaluate(() => {
    localStorage.setItem('unrelated', 'keep');
    localStorage.setItem('koi.favorites', JSON.stringify({ items: [], hidden: ['https://guide.test/?lang=en'] }));
  });
  await backups(target);
  const previous = await storage(target);
  await choose(target, JSON.stringify(data));
  await target.getByText(/Ana.*1 link/).waitFor();
  assert.ok(await target.locator('#backups').evaluate(d => d.scrollWidth <= d.clientWidth));
  await click(target, 'Cancel import');
  assert.deepEqual(await storage(target), previous);
  await choose(target, JSON.stringify(data));
  await click(target, 'Restore backup');
  await target.getByText('Welcome, Ana!', { exact: true }).waitFor();
  assert.equal(await target.getByRole('link').getAttribute('href'), link.url);
  assert.ok(await target.getByRole('button', { name: 'Play animation' }).isVisible());
  await target.reload();
  await target.getByText('Welcome, Ana!', { exact: true }).waitFor();
  assert.equal((await storage(target)).unrelated, 'keep');
  assert.equal(await target.getByRole('searchbox').getAttribute('aria-label'), 'Search the web with Brave');
  await backups(target);
  assert.deepEqual(await download(target), backup);
  await click(target, 'Use Helium profile');
  await target.getByText('Welcome, Sam!', { exact: true }).waitFor();
  assert.equal(await target.getByRole('link').getAttribute('href'), 'https://other.test/');
});

test('invalid files explain the problem without touching saved settings', async t => {
  const page = await open(t);
  await backups(page);
  const previous = await storage(page);
  for (const [text, error] of [
    ['{broken', /valid/i], [JSON.stringify({ ...backup, version: 9 }), /version/i],
    [JSON.stringify({ ...backup, links: [null] }), /valid/i], [' '.repeat(1024 * 1024 + 1), /1 MB/i],
  ]) {
    await choose(page, text);
    await page.getByRole('alert').filter({ hasText: error }).waitFor();
    assert.deepEqual(await storage(page), previous);
    assert.equal(await page.getByRole('button', { name: 'Restore backup' }).count(), 0);
  }
});

test('a storage failure rolls back an import and keeps the previous greeting', async t => {
  const page = await open(t);
  await page.evaluate(() => {
    localStorage.setItem('greeting', JSON.stringify({ mode: 'plain', lines: [] }));
    const set = Storage.prototype.setItem;
    let calls = 0;
    Storage.prototype.setItem = function (key, value) {
      if (++calls === 2) throw new DOMException('Full', 'QuotaExceededError');
      set.call(this, key, value);
    };
  });
  const previous = await storage(page);
  await backups(page);
  await choose(page, JSON.stringify(backup));
  await click(page, 'Restore backup');
  await page.getByRole('alert').filter({ hasText: /save/i }).waitFor();
  assert.deepEqual(await storage(page), previous);
});

test('save picker writes a versioned file; cancel does not trigger a second download', async t => {
  const page = await open(t, { name: 'Home' });
  await backups(page);
  await page.evaluate(() => {
    window.showSaveFilePicker = async () => ({
      createWritable: async () => ({
        write: async blob => { window.saved = JSON.parse(await blob.text()); },
        close: async () => { window.closedFile = true; },
      }),
    });
  });
  await click(page, 'Export backup');
  await page.waitForFunction(() => window.closedFile);
  assert.deepEqual(await page.evaluate(() => window.saved), {
    version: 1, name: 'Home', links: [], greeting: { mode: 'rotate', lines: [] }, paused: false,
  });
  const downloads = [];
  page.on('download', d => downloads.push(d));
  await page.evaluate(() => {
    window.showSaveFilePicker = async () => { throw new DOMException('Cancel', 'AbortError'); };
  });
  await click(page, 'Export backup');
  assert.deepEqual(downloads, []);
});

test('sensitive links block export and cannot be restored from an untrusted file', async t => {
  const privateLink = { title: 'Private', url: 'https://example.test/login?key=private' };
  const page = await open(t, { links: [privateLink] });
  await page.evaluate(() => { window.showSaveFilePicker = async () => { window.called = true; }; });
  await backups(page);
  await click(page, 'Export backup');
  assert.match(await page.getByRole('alert').innerText(), /example\.test/);
  assert.equal(await page.evaluate(() => window.called), undefined);
  await choose(page, JSON.stringify({ ...backup, links: [privateLink] }));
  await page.getByRole('alert').filter({ hasText: /login details/ }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Restore backup' }).count(), 0);
});
