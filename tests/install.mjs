// The installable site: manifest accepted, works with no network, menu fits small phones, updates only from the menu.
import { open, wait } from './lib.mjs'; import assert from 'node:assert'; import { readFileSync, writeFileSync } from 'node:fs';
const url = process.argv[2], t = await open([[375, 667, 1], [667, 375, 1]]), [p, l] = t.pages; if (url) for (const x of [p, l]) { await x.goto(url); await x.waitForFunction('window.overload'); }
const cdp = await p.createCDPSession(), m = await cdp.send('Page.getAppManifest'); assert.equal(m.errors.length, 0); assert.match(m.data, /Overload/);
const bad = await cdp.send('Page.getInstallabilityErrors'); console.log('installability problems:', JSON.stringify(bad.installabilityErrors));
await p.waitForFunction(() => navigator.serviceWorker.controller, { timeout: 15000 }); await wait(500);
for (const [x, n] of [[p, 'p'], [l, 'l']]) { await x.evaluate(() => { document.querySelector('#install').hidden = false; }); await x.screenshot({ path: `tests/out/install-${n}.png` }); console.log(n, 'menu scrolls:', await x.$eval('#menu', e => e.scrollHeight > e.clientHeight + 1)); }
await p.setOfflineMode(true); await p.reload(); await p.waitForFunction('window.overload', { timeout: 10000 }); await p.click('[data-level=easy]'); await wait(3600); assert(await p.evaluate(() => overload.engine.t > 0)); console.log('opens and plays with no network'); await p.setOfflineMode(false);
if (!url) { // a new version arrives during a round
  const sw = readFileSync('docs/sw.js', 'utf8'); try { writeFileSync('docs/sw.js', sw.replace(/overload-\w+/, 'overload-test')); await p.evaluate(() => { window.old = 1; const e = overload.engine; e.nextSpawn = 1e9; e.tasks.slice().forEach(k => e.drop(k)); return navigator.serviceWorker.getRegistration().then(r => r.update()); }); await wait(4000);
    assert.equal(await p.evaluate(() => window.old), 1); assert.equal(await p.evaluate(() => document.body.dataset.screen), 'play'); await p.evaluate(() => document.querySelector('#home').click()); await p.waitForFunction(() => !window.old, { timeout: 8000 }); console.log('update waits for the end of the round'); } finally { writeFileSync('docs/sw.js', sw); } }
console.log('errors', t.errors.filter(e => !/ERR_INTERNET|WebSocket/.test(e))); await t.close();
