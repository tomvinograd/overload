// The campaign on the screen: the first flight with real touches, then every page and flight up to both endings, a failed try, and what is kept.
// node tests/story.mjs port|small|land|desk start|end: chapters 1 to 4, or 5 to the endings.
import { open, wait, hands } from './lib.mjs'; import assert from 'node:assert';
const S = { desk: [1440, 810], land: [800, 360, 1], port: [393, 851, 1], small: [360, 640, 1] }, only = process.argv[2] || 'port', half = process.argv[3] || 'start';
const t = await open([S[only]], '?relay=ws://127.0.0.1:9'), p = t.pages[0], shot = n => p.screenshot({ path: `tests/out/story-${only}-${n}.png` }), h = await hands(p, only !== 'desk');
const screen = s => p.waitForFunction(s => document.body.dataset.screen === s, { timeout: 9000 }, s), text = q => p.$eval(q, e => e.innerText.replace(/\s+/g, ' ')), fits = [];
const page = async () => { await wait(60); const f = await p.evaluate(() => { const e = document.querySelector('#tale'), r = e.getBoundingClientRect(); return [e.scrollHeight - e.clientHeight, Math.round(r.top), Math.round(innerHeight - r.bottom)]; }); if (f[0] > 1 || f[1] < 0 || f[2] < 0) fits.push([await text('#taletext'), ...f]); };
const read = async (stop = () => false) => { for (let i = 0; i < 9; i++) { await page(); if (stop(await text('#tale'))) return; const last = (await text('#talenext')) !== 'Next'; if (last) return; await p.click('#talenext'); } };
const live = () => p.waitForFunction(() => overload.view.live, { polling: 30, timeout: 9000 });
const win = () => p.evaluate(() => { const e = overload.engine; e.nextSpawn = e.nextBreak = e.nextGold = 1e9; e.done = e.ch.goal - 1; for (const k of [...e.tasks]) e.drop(k); e.finish(e.make('knob', 'normal')); });
// A flight by hand to the next place: the mark, the first words, the goal ahead and close by, and the arrival.
const flown = []; const sail = async (key, crash) => {
  await screen('flight'); await wait(700); const e = await p.evaluate(() => { const e = overload.flying.e; e.safe = 1e9; return { left: e.left(), points: document.querySelector('#points').textContent, say: document.querySelector('#say').textContent, name: overload.sky.name }; }); assert(e.left > 1500 && e.say && e.name, JSON.stringify(e)); if (key === 2) assert.match(await text('#topline'), /to go/);
  if (crash) { for (let i = 0; i < 3; i++) { await p.evaluate(() => { const e = overload.flying.e; e.safe = 0; Object.assign(e.rocks[1], e.ahead(4, 0, 0), { r: 6 }); }); await wait(200); } await screen('tale'); assert.match(await text('#tale'), /Try again.*Main menu/); await page(); await p.click('#talenext'); await wait(300); return sail(key); }
  await p.evaluate(() => { const e = overload.flying.e, g = e.goal; g.x = 60; g.y = 40; g.z = -900; e.f = { x: 0, y: 0, z: -1 }; e.r = { x: 1, y: 0, z: 0 }; e.u = { x: 0, y: 1, z: 0 }; }); await wait(200); await shot('trip-' + key);
  await p.evaluate(() => { const g = overload.flying.e.goal; g.x = 30; g.y = 20; g.z = -290; }); await wait(150); await shot('near-' + key); await p.waitForFunction(() => overload.flying?.e.arrived, { polling: 30, timeout: 5000 }); flown.push(key); await p.waitForFunction(() => !overload.flying, { timeout: 5000 });
};
if (half === 'end') { await p.evaluate(() => { localStorage.ovStory = JSON.stringify({ at: 4, y4: 11 }); }); await p.reload(); await p.waitForFunction('window.overload'); await p.click('#campaign'); await p.click('[data-saga=go]'); await screen('tale'); await read(); await p.click('#talenext'); await sail(4); await screen('tale'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.ovStory).trip), 4); await read(); await p.click('#talenext'); await live(); await win(); await screen('tale'); } else {
await wait(400); await shot('menu'); console.log('menu scrolls:', await p.$eval('#menu', e => e.scrollHeight > e.clientHeight + 1));
await p.click('#campaign'); await screen('tale'); await wait(500); await shot('page1'); await read(); await p.click('#talenext'); await live();
{      // some tasks by hand, one at a time so that a slow computer does not lose
  for (let n = 0; n < 6; n++) { await p.waitForFunction(() => overload.engine.tasks.length, { polling: 30, timeout: 6000 }); const k = await p.evaluate(() => { const e = overload.engine, k = e.tasks[0]; for (const o of [...e.tasks]) { o.left = o.total = 60; if (o !== k) e.drop(o); } return { kind: k.kind, want: k.want, ctl: { ...e.ctl }, done: e.done }; }); await h.work(k.kind, k); await p.waitForFunction(d => overload.engine.done > d, { polling: 30, timeout: 4000 }, k.done); if (n === 1) await shot('say'); }
  assert.match(await text('#clock'), /Tasks ?\d+\/12/); }
// a failed try
await p.evaluate(() => { const e = overload.engine; e.lives = 1; const k = e.tasks[0] || e.make('knob', 'normal'); k.left = 0.01; }); await screen('tale'); assert.match(await text('#tale'), /Try again/); await page(); await shot('failed'); await p.click('#talenext'); await live(); assert.equal(await p.evaluate(() => overload.engine.ease), 1.3); await win(); await screen('tale'); }
for (let i = half === 'end' ? 5 : 1; i <= (half === 'end' ? 7 : 4); i++) {
  await read(); await wait(80); await p.click('#talenext');
  await wait(100); await shot('ch' + (i + 1)); if (i === 7) break; await read(); await p.click('#talenext'); if ([2, 3, 4, 6].includes(i)) { await sail(i, i === 2); if (i < 6) { await screen('tale'); await read(); await p.click('#talenext'); } } await live();
  if (i === 4 || i === 6) { await p.evaluate(() => { const e = overload.engine; e.make(e.free()[0], 'gold', { attack: 'jam' }); e.make(e.free()[0], 'normal'); e.flown += 40; }); await wait(1300); await shot('fly' + (i + 1)); }
  if (i === 3) { await wait(900); await shot('fly4'); assert.match(await text('#clock'), /Home \+\d+ years?/); } await win(); await screen('tale');
}
if (half === 'end') for (const [n, end] of [[1, 'home'], [2, 'friend']]) {
  await read(); await wait(500); if (n === 1) await shot('choice'); const b = await p.$$('#talepick button'); assert.equal(b.length, 2); await b[n - 1].click(); await wait(500); await shot(end); await read(); await p.click('#talenext'); await sail(end); if (end === 'home') { await screen('tale'); await read(); await p.click('#talenext'); } await live(); await win(); await screen('tale'); await wait(700); await shot('end-' + end); await read(); await wait(300); await shot('last-' + end);
  if (n === 1) { assert.match(await text('#taleskip'), /differently/); await p.click('#taleskip'); }
}
if (half === 'end') { await p.click('#talenext'); await screen('menu'); await p.reload(); await p.waitForFunction('window.overload'); await p.click('#campaign'); await screen('choose'); assert.match(await text('#choose'), /both endings/); await wait(200); await shot('goon'); await p.click('[data-saga=list]'); await wait(200); assert.equal((await p.$$('#choices button')).length, 8); await shot('chapters');
await p.click('[data-chapter="4"]'); await p.click('#taleskip'); await screen('flight'); await wait(300); await p.click('#land'); await screen('menu'); await p.click('#campaign'); await p.click('[data-saga=list]'); await p.click('[data-chapter="1"]'); await p.click('#taleskip'); await live(); await p.click('#stop'); await screen('menu');
await p.click('#practice'); await p.click('[data-mode=learn]'); await live(); assert.equal(await text('#stop'), 'Finish'); }
console.log(only, half, 'campaign ok; flown', flown.join(), '; pages that do not fit:', fits, 'errors', t.errors.filter(e => !/WebSocket/.test(e))); await t.close(); if (fits.length) process.exit(1);
