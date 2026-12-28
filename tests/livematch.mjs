// Finding a rival on the live site. Does nothing if a real player is looking right now.
import { open, wait } from './lib.mjs'; const U = 'https://tomvinograd.github.io/overload/';
const t = await open([[393, 851, 1], [800, 500]]), [a, b] = t.pages; for (const p of [a, b]) { await p.goto(U); await p.waitForFunction(() => window.overload?.hall?.online, { timeout: 15000 }); } await wait(2500);
if (await a.$eval('#seeking', e => e.textContent)) console.log('a real player is looking now; not disturbing'); else {
  await a.type('#name', 'Test A'); await b.type('#name', 'Test B'); await a.click('#find'); await b.waitForFunction(() => /Test A/.test(document.querySelector('#seeking').textContent), { timeout: 8000 }); const s = Date.now(); await b.click('#find');
  for (const p of [a, b]) await p.waitForFunction(() => document.body.dataset.screen === 'play', { timeout: 15000 }); console.log('live: seen, matched and flying after', Date.now() - s, 'ms', await a.evaluate(() => [...overload.round.rivals.values()].map(r => r.name).join())); }
console.log('errors', t.errors); await t.close();
