const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const base = process.env.SITE_URL || pathToFileURL(path.join(__dirname, '../docs/')).href;
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('requestfailed', req => errors.push(req.url()));
    page.on('request', req => { if (!req.url().startsWith(base)) errors.push(req.url()); });
    for (const lang of ['en','ru']) {
      for (const width of [320,390,860,1280]) {
        await page.setViewportSize({width,height:840});
        const prefix = lang === 'ru' ? 'ru/' : '';
        await page.goto(base + prefix + 'index.html');
        assert.equal(await page.locator('html').getAttribute('lang'), lang);
        assert.equal(await page.locator('article').count(), 5);
        assert.equal(await page.locator('.links a').count(), 10);
        assert.equal(await page.locator('#runtime').innerText(), lang === 'ru' ? '12 ч 20 мин' : '12 h 20 min');
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.evaluate(() => Promise.all([...document.images].map(img => {img.loading = 'eager'; return img.decode();})));
        if (process.env.CAPTURE && [390,1280].includes(width)) {
          await page.screenshot({path:path.join(process.env.CAPTURE, lang + width + '.png'), fullPage:true});
        }
        await page.locator('#charge').fill('10');
        assert.match(await page.locator('#runtime').innerText(), /^0 .+ 0 /);
        await page.locator('#charge').fill('76');
        await page.locator('#load').fill('1440');
        assert.match(await page.locator('#runtime').innerText(), /^6 .+ 10 /);
        for (const theme of ['dark','light']) {
          await page.locator('button').click();
          assert.equal(await page.locator('.kind0 img[src$="-' + theme + '.png"]').count(), 2);
          await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
        }
      }
      if (base.startsWith('https:')) {
        await page.locator('nav [hreflang]').click();
        assert.notEqual(await page.locator('html').getAttribute('lang'),lang);
      }
    }
    assert.deepEqual(errors, []);
    console.log('Both languages and four widths passed');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
