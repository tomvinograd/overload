// How a full room of eight looks: lobby, flight and the list for someone who is out. The other seven are made up here.
import { open, wait, pick } from './lib.mjs'; import assert from 'node:assert';
const only = process.argv[2] || 'port', t = await open([{ port: [375, 667, 1], land: [667, 375, 1], desk: [1280, 720] }[only]], '?relay=ws://127.0.0.1:9'), p = t.pages[0], shot = n => p.screenshot({ path: `tests/out/crowd-${only}-${n}.png` });
await p.type('#name', 'Tom'); await p.click('#create'); await wait(400);
const txt = q => p.$eval(q, e => e.textContent);
const say = (i, k, m) => p.evaluate((i, k, m) => { const r = overload.room; if (k === 'hi') { const q = r.players.get('p' + i) || { id: 'p' + i, born: r.born + 9 + i }; Object.assign(q, { at: performance.now() + 1e6, name: m.n, playing: false }); r.players.set(q.id, q); r.on('state'); } else r.on(k, { f: 'p' + i, r: overload.round.id, ...m }); }, i, k, m);
await p.evaluate(() => { Object.defineProperty(overload.room, 'online', { get: () => true }); });
// a message from the version before this one: nobody joins, and the lobby says why
await p.evaluate(async () => { const r = overload.room, iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, r.key, new TextEncoder().encode(JSON.stringify({ k: 'hi', f: 'old', s: 1, v: 1, n: 'Old' })))), d = new Uint8Array(12 + c.length); d.set(iv); d.set(c, 12); await r.read(d); });
assert.match(await p.$eval('#lobbynote', e => e.textContent), /older version/); assert.equal(await p.evaluate(() => overload.room.players.size), 0);
const N = ['דנה', 'Gil', 'Maximilian X', 'Noa', 'Adam', 'Lia', 'Omer']; for (let i = 0; i < 7; i++) await say(i, 'hi', { n: N[i] }); await wait(200); await shot('lobby');
await p.evaluate(() => document.querySelector('#start').click()); await wait(3800); await p.evaluate(() => { overload.engine.calm(); overload.engine.make('rocks', 'normal'); overload.engine.make('knob', 'normal', { fix: true }); overload.engine.make('seq', 'normal'); });
for (let i = 0; i < 7; i++) await say(i, 'st', { n: 2, u: 0.5, l: 3 - i % 3, t: 1 }); await wait(1200); await shot('play');
assert.equal(await p.evaluate(() => document.querySelectorAll('.rival').length), 7);
// a press on a name aims at that pilot, and the next attack goes there
const chip = await p.evaluate(() => { overload.engine.drop(overload.engine.busy('rocks')); overload.engine.drop(overload.engine.busy('knob')); const b = [...document.querySelectorAll('.rival')][3].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.mouse.click(...chip); assert.equal(await p.evaluate(() => overload.round.target), 'p3');
await p.evaluate(() => { const e = overload.engine, k = e.make('knob', 'gold', { attack: 'breach' }); e.set('knob', k.want); }); await wait(300); assert.equal(await p.evaluate(() => overload.round.rivals.get('p3').sent), 1); await shot('aim');
await p.evaluate(() => { overload.engine.calm(); overload.engine.roundLeft = 0.01; }); await wait(600); await shot('rest1'); await p.click('[data-hard="3"]'); await wait(300); await shot('rest2'); await p.click('#restback'); await pick(p, 'leak'); await wait(300); await shot('rest'); console.log(only, 'break scrolls:', await p.$eval('#rest', e => e.scrollHeight > e.clientHeight + 1), await txt('#restnote')); await p.evaluate(() => { overload.round.rest = 0.1; }); await wait(400); await p.evaluate(() => { overload.engine.calm(); overload.engine.make('knob', 'normal'); });
await say(5, 'dead', { t: 3 }); await wait(200); assert.equal(await p.evaluate(() => [...document.querySelectorAll('.rival')].filter(e => !e.hidden).length), 6);
await p.evaluate(() => { overload.engine.lives = 1; overload.engine.tasks[0].left = 0; }); await wait(2300); await shot('watch'); await say(0, 'st', { n: 1, u: 1, l: 1, t: 8 }); await wait(200);
assert.equal(await p.evaluate(() => document.querySelectorAll('#ranks .hearts').length), 6); for (const i of [1, 2, 3, 4, 6]) await say(i, 'dead', { t: 10 + i }); await wait(2000); await shot('end'); assert.match(await p.$eval('#ranks .first', e => e.textContent), /דנה/);
assert.match(await p.$eval('#why', e => e.textContent), /You came 7th of 8/); console.log(only, 'full room ok; errors', t.errors.filter(e => !/WebSocket/.test(e))); await t.close();
