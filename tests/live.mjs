// Two pilots on the live site; the second comes in through the invite link.
import { open, wait } from './lib.mjs'; const U = 'https://tomvinograd.github.io/overload/';
const t = await open([[393, 851, 1], [800, 500]]), [a, b] = t.pages; await a.goto(U); await a.waitForFunction('window.overload'); await a.type('#name', 'Ann'); await a.click('#create'); await wait(300);
const link = a.url(); await b.goto(link); await b.waitForFunction('window.overload'); await b.type('#name', 'Ben'); await b.click('#joinform button');
await a.waitForFunction(() => !document.querySelector('#start').disabled, { timeout: 20000 }); await a.click('#start'); await b.waitForFunction(() => document.body.dataset.screen === 'play', { timeout: 9000 }); await wait(3500);
for (const p of [a, b]) await p.evaluate(() => { const e = overload.engine; e.nextSpawn = e.nextGold = 1e9; e.tasks.slice().forEach(k => e.drop(k)); });
await a.evaluate(() => { const e = overload.engine, k = e.make('knob', 'gold', { attack: 'wheel' }); e.set('knob', k.want); }); await b.waitForFunction(() => overload.engine.tasks.some(k => k.source === 'attack'), { timeout: 8000 });
await b.evaluate(() => { overload.engine.tasks[0].left = 0.01; }); for (const p of [a, b]) await p.waitForFunction(() => document.body.dataset.screen === 'result', { timeout: 9000 });
console.log(link.replace(/\d{5}$/, '#####'), '| Ann:', await a.$eval('#verdict', e => e.textContent), '| Ben:', await b.$eval('#verdict', e => e.textContent), '| errors', t.errors); await t.close();
