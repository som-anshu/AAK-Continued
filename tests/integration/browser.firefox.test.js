import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from '../../scripts/shared.js';

// Playwright is deliberately optional: the project has no runtime dependencies
// and CI without a browser must still pass. When it is installed, this test runs
// Firefox for real.
let playwright = null;
try {
  playwright = await import('playwright');
} catch {
  playwright = null;
}

const skip = playwright === null ? 'playwright is not installed (npm i -D playwright && npx playwright install firefox)' : false;

test('Firefox: userscript mitigates fixtures and preserves legitimate UI', { skip }, async (t) => {
  const userscript = await readFile(join(ROOT, 'userscripts', 'aak-continued.user.js'), 'utf8');
  const browser = await playwright.firefox.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();

  const open = async (name) => {
    await page.goto(pathToFileURL(join(ROOT, 'tests', 'fixtures', `${name}.html`)).href);
    await page.addScriptTag({ content: userscript });
  };

  await t.test('basic overlay is removed and content stays usable', async () => {
    await open('basic-overlay');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#adblock-overlay').count(), 0);
    assert.equal(await page.locator('#content').count(), 1);
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).overflow), 'auto');
  });

  await t.test('delayed overlay is removed after injection', async () => {
    await open('delayed-overlay');
    await page.waitForTimeout(1800);
    assert.equal(await page.locator('#delay-overlay').count(), 0);
  });

  await t.test('SPA overlay injected after pushState is removed', async () => {
    await open('spa-dynamic');
    await page.click('#nav');
    await page.waitForTimeout(1400);
    assert.equal(await page.locator('#spa-overlay').count(), 0);
  });

  await t.test('legitimate modal and consent dialogs survive', async () => {
    await open('false-positive-modal');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#settings-modal').count(), 1);
    await open('false-positive-consent');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#cookie-consent').count(), 1);
  });
});
