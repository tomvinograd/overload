// The menu says which version this is, and whether the site has a newer one.
import { open, wait } from './lib.mjs'; import assert from 'node:assert'; import { readFileSync } from 'node:fs';
const t = await open([[393, 851, 1], [360, 640, 1], [800, 360, 1]], '?relay=ws://127.0.0.1:9'), { version, day } = JSON.parse(readFileSync('docs/version.json', 'utf8')), text = p => p.$eval('#version', e => e.textContent);
for (const [i, p] of t.pages.entries()) { await p.waitForFunction(() => /up to date/.test(document.querySelector('#version').textContent), { timeout: 8000 }); assert.equal(await text(p), `Version ${version} (${day}), up to date`); await p.$eval('#version', e => e.scrollIntoView()); await p.screenshot({ path: `tests/out/version-${i}.png` }); }
const p = t.pages[0], again = () => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
await p.evaluate(v => { window.real = fetch; window.fetch = async (u, o) => String(u).startsWith('version.json') ? new Response(JSON.stringify({ version: v + 1 })) : real(u, o); }, version); await again(); await wait(300); assert.match(await text(p), new RegExp(`Version ${version + 1} is out`)); await p.screenshot({ path: 'tests/out/version-new.png' });
await p.evaluate(() => { window.fetch = async () => { throw Error('offline'); }; }); await again(); await wait(200); assert.equal(await text(p), `Version ${version} (${day})`);
console.log('version ok:', version, day, 'errors', t.errors.filter(e => !/WebSocket/.test(e))); await t.close();
