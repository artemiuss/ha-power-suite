const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const base = process.env.SITE_URL || pathToFileURL(path.join(__dirname, '../docs/')).href;

async function text(page, expected) {
  for (const [id, value] of Object.entries(expected)) {
    assert.equal(await page.locator('#' + id).textContent(), value, id);
  }
}

// The page and each demo column must fit, including content clipped by the panel.
async function fits(page) {
  assert.deepEqual(await page.evaluate(() => {
    const wide = [...document.querySelectorAll('.panel:not([hidden]), .panel:not([hidden]) *, .tabs, .tabs *')]
      .filter(node => node.scrollWidth > node.clientWidth + 1 && node.clientWidth && getComputedStyle(node).display !== 'inline')
      .map(node => node.id || node.className || node.tagName);
    if (document.documentElement.scrollWidth > innerWidth) wide.push('page');
    return wide;
  }), []);
}

async function openDemo(page, name) {
  await page.locator('#tab-' + name).click();
  assert.deepEqual(await page.locator('[role=tabpanel]:visible').evaluateAll(nodes => nodes.map(n => n.id)), ['demo-' + name]);
  assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('id'), 'tab-' + name);
  await fits(page);
}

async function checkDemos(page) {
  const rows = selector => page.locator(selector).evaluateAll(nodes => nodes.map(n => [...n.children].map(c => c.textContent).filter(Boolean).join('|')));

  await openDemo(page, 'plug');
  assert.deepEqual(await rows('#plug-list li'), ['Office|3.60 kWh','Kitchen|2.40 kWh','Laundry|1.20 kWh']);
  await text(page, {'plug-status':'Unusually high use · Office'});
  await page.locator('#plug-office').fill('1.4');
  await text(page, {'plug-status':'Unusually high use · Office'});
  await page.locator('#plug-office').fill('1.3');
  await text(page, {'plug-status':'No unusually high use'});
  await page.locator('#plug-office').fill('0.1');
  assert.deepEqual(await rows('#plug-list li'), ['Kitchen|2.40 kWh','Laundry|1.20 kWh','Studio|0.30 kWh']);
  await page.locator('#plug-office').fill('3.6');
  await page.locator('[name=plug-view][value=week]').check();
  assert.deepEqual(await rows('#plug-list li'), ['Kitchen|16.80 kWh','Office|9.00 kWh','Laundry|8.40 kWh']);
  await text(page, {'plug-status':'Estimated standby · Studio 3.5 W'});
  await page.locator('[name=plug-view][value=live]').check();
  assert.deepEqual(await rows('#plug-list li'), ['Office|300 W','Kitchen|180 W','Laundry|95 W','Studio|40 W','Other loads|106 W']);
  assert.equal(await page.locator('#plug-office').isVisible(), false);
  await fits(page);

  await openDemo(page, 'grid');
  await text(page, {'grid-deadline':'08:00 tomorrow · 10 h 0 min to go','grid-budget':'888 W','grid-house':'1400 W','grid-status':'Reduce by at least 512 W','grid-detail':'Turning off the loads below is enough.'});
  assert.deepEqual(await rows('#grid-plan tbody tr'), ['Water heater|600 W']);
  await page.locator('#grid-charge').fill('30');
  assert.deepEqual(await rows('#grid-plan tbody tr'), ['Water heater|600 W','Workshop|300 W','Office|200 W']);
  await text(page, {'grid-status':'Reduce by at least 1131 W','grid-detail':'Still 31 W over budget with every listed load off.'});
  await fits(page);
  await page.locator('#grid-charge').fill('10');
  await text(page, {'grid-budget':'0 W','grid-status':'0 W available'});
  assert.equal(await page.locator('#grid-plan').isVisible(), false);
  await page.locator('#grid-charge').fill('13');
  await text(page, {'grid-status':'Below the 50 W estimate floor','grid-detail':'This target cannot be verified.'});
  assert.equal(await page.locator('#grid-plan').isVisible(), false);
  await page.locator('#grid-charge').fill('76');
  await page.locator('#grid-heater').uncheck();
  await text(page, {'grid-house':'800 W','grid-status':'The battery should last until 08:00'});
  await page.locator('#grid-target').fill('22:00');
  await text(page, {'grid-deadline':'22:00 tomorrow · 24 h 0 min to go','grid-budget':'370 W'});
  assert.deepEqual(await rows('#grid-plan tbody tr').then(r => r.map(row => row.split('|')[0])), ['Workshop','Office']);
  await page.locator('#grid-target').fill('22:01');
  await text(page, {'grid-deadline':'22:01 today · 0 h 1 min to go'});
  await page.locator('#grid-target').fill('');
  await text(page, {'grid-status':'Choose a time','grid-budget':'–'});
  assert.equal(await page.locator('#grid-plan').isVisible(), false);

  await openDemo(page, 'updates');
  await text(page, {'updates-status':'Ready · would notify you'});
  await page.locator('#updates-install').check();
  await text(page, {'updates-status':'Ready · would request the update'});
  for (const [id, blocked, ready] of [['grid','25','30'],['charge','50','51'],['backup','13','11']]) {
    await page.locator('#updates-' + id).fill(blocked);
    await text(page, {'updates-status':'Blocked by 1 check'});
    await page.locator('#updates-' + id).fill(ready);
    await text(page, {'updates-status':'Ready · would request the update'});
  }
  await page.locator('#updates-busy').check();
  await page.locator('#updates-charge').fill('0');
  await text(page, {'updates-status':'Blocked by 2 checks'});
  assert.equal(await page.locator('#updates-list .wait').count(), 2);
  await fits(page);

  await openDemo(page, 'tray');
  const grid = value => page.locator('[name=tray-grid][value=' + value + ']').check();
  const charge = value => page.locator('#tray-charge').fill(value);
  await text(page, {'tray-alert':'No alerts yet','tray-line1':'Grid on · 76%','tray-line2':'Backup ≈ 12h 20m'});
  await charge('20');
  await text(page, {'tray-alert':'Low battery.'});
  await grid('off');
  await text(page, {'tray-alert':'Grid power lost. Low battery.','tray-detail':'Charge 20%.','tray-line1':'GRID OFF · 20%','tray-line2':'≈1h 52m left'});
  await grid('on');
  await text(page, {'tray-alert':'Grid power restored.'});
  await charge('24');
  await charge('20');
  await text(page, {'tray-alert':'Grid power restored.'});
  await charge('26');
  await charge('19');
  await text(page, {'tray-alert':'Low battery.','tray-detail':'Charge 19%.'});
  await charge('100');
  await text(page, {'tray-icon':'100','tray-line1':'Grid on · 100% (full)'});
  await grid('missing');
  await text(page, {'tray-icon':'?','tray-line1':'Inverter data unavailable','tray-alert':'Low battery.'});
  assert.equal(await page.locator('#tray-charge').isDisabled(), true);
  await fits(page);
  await grid('on');
  await text(page, {'tray-alert':'Low battery.'});
  await grid('missing');
  await grid('off');
  await text(page, {'tray-alert':'Grid power lost.','tray-line1':'GRID OFF · 100%'});
  await charge('14');
  await text(page, {'tray-line2':'≈45m left'});

  // One tab stop, with wrapping arrow keys, Home and End.
  await page.locator('#tab-tray').focus();
  for (const [key, name] of [['ArrowRight','plug'],['ArrowLeft','tray'],['Home','plug'],['ArrowRight','grid'],['End','tray']]) {
    await page.keyboard.press(key);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'tab-' + name);
    assert.equal(await page.locator('#demo-' + name).isVisible(), true);
    assert.equal(await page.locator('[role=tab][tabindex="0"]').count(), 1);
  }
  // The calculator keeps its own values.
  assert.match(await page.locator('#runtime').innerText(), /^6 .+ 10 /);
}

async function checkLinks(page) {
  await page.goto('about:blank');
  await page.goto(base + 'index.html#demos');
  await page.waitForFunction(() => Math.abs(document.getElementById('demos').getBoundingClientRect().top) < innerHeight / 2);
  await page.goto('about:blank');
  await page.goto(base + 'index.html#demo-updates');
  assert.equal(await page.locator('#demo-updates').isVisible(), true);
  assert.equal(await page.locator('.try:visible').count(), 4);
  for (const name of ['plug','grid','updates','tray']) {
    await page.locator('.try[href="#demo-' + name + '"]').click();
    await page.waitForFunction(id => {
      const box = document.getElementById(id).getBoundingClientRect();
      return box.top >= 0 && box.top < innerHeight / 2;
    }, 'demo-' + name);
    assert.equal(await page.locator('[role=tab][aria-selected=true]').getAttribute('id'), 'tab-' + name);
  }
  await page.goBack();
  await page.waitForFunction(() => !document.getElementById('demo-updates').hidden);
}

// The address must reopen the tab on screen without extra history entries or scrolling.
async function checkAddress(page) {
  const state = () => page.evaluate(() => ({hash: location.hash, length: history.length, top: scrollY}));
  const reopen = async name => {
    await page.goto('about:blank');
    await page.goto(base + 'index.html#demo-' + name);
  };
  await reopen('grid');
  await page.locator('#tab-updates').scrollIntoViewIfNeeded();
  const before = await state();
  await page.locator('#tab-tray').click();
  // A shorter panel can end the page above the old position.
  const end = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  assert.deepEqual(await state(), {...before, hash: '#demo-tray', top: Math.min(before.top, end)});
  await page.reload();
  assert.equal(await page.locator('#demo-tray').isVisible(), true);

  await reopen('grid');
  await page.locator('#tab-grid').focus();
  const {length} = await state();
  for (const [key, name] of [['ArrowRight','updates'],['End','tray'],['ArrowRight','plug'],['ArrowLeft','tray'],['Home','plug']]) {
    await page.keyboard.press(key);
    const now = await state();
    assert.deepEqual([now.hash, now.length], ['#demo-' + name, length], key);
  }
}

// Browsers can restore controls after the script has already rendered.
async function checkRestored(page) {
  await page.goto(base + 'index.html');
  await page.evaluate(() => {
    document.querySelector('[name=tray-grid][value=off]').checked = true;
    document.getElementById('grid-charge').value = '10';
    window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted:false}));
  });
  await text(page, {'tray-line1':'GRID OFF · 76%','tray-alert':'No alerts yet','grid-status':'0 W available'});
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('requestfailed', req => errors.push(req.url()));
    page.on('request', req => { if (!req.url().startsWith(base)) errors.push(req.url()); });
    for (const width of [320,390,860,1280]) {
      await page.setViewportSize({width,height:840});
      await page.goto(base + 'index.html');
      assert.equal(await page.locator('html').getAttribute('lang'), 'en');
      assert.equal(await page.locator('article').count(), 6);
      assert.equal(await page.locator('.links a').count(), 12);
      const rules = await page.locator('#grid-load-manager .description > p').innerText();
      assert.match(rules, /a load with the default low priority switches off as soon as the grid fails/);
      assert.match(rules, /Automatic restart and the one-shot switch-off each need separate permission/);
      assert.equal(await page.locator('#runtime').innerText(), '12 h 20 min');
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.evaluate(() => Promise.all([...document.images].map(img => {img.loading = 'eager'; return img.decode();})));
      if (process.env.CAPTURE && [390,1280].includes(width)) {
        await page.screenshot({path:path.join(process.env.CAPTURE, 'en' + width + '.png'), fullPage:true});
      }
      await page.locator('#charge').fill('10');
      assert.match(await page.locator('#runtime').innerText(), /^0 .+ 0 /);
      await page.locator('#charge').fill('76');
      await page.locator('#load').fill('1440');
      assert.match(await page.locator('#runtime').innerText(), /^6 .+ 10 /);
      for (const theme of ['dark','light']) {
        await page.locator('.heading button').click();
        assert.equal(await page.locator('.kind0 img[src$="-' + theme + '.png"]').count(), 3);
        await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
      }
      await checkDemos(page);
    }
    for (const width of [390,1280]) {
      await page.setViewportSize({width,height:800});
      await checkLinks(page);
      await checkAddress(page);
    }
    await checkRestored(page);
    const plain = await browser.newPage({javaScriptEnabled:false});
    await plain.goto(base + 'index.html');
    assert.equal(await plain.locator('#demos').isVisible(), false);
    assert.equal(await plain.locator('.try:visible').count(), 0);
    assert.equal(await plain.locator('article:visible').count(), 6);
    assert.deepEqual(errors, []);
    console.log('Catalog and demos passed at four widths');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e); process.exitCode=1;});
