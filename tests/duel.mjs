// Two or more players (node tests/duel.mjs [number|real]) in separate browsers: join, start, attack, lose, play again, leave.
import { open, wait } from './lib.mjs'; import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import assert from 'node:assert';
const real = process.argv[2] === 'real', n = +process.argv[2] || 2; let q = '';
if (!real) { const { WebSocketServer } = createRequire(import.meta.url)('ws'), all = new Set(), w = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  w.on('connection', s => { all.add(s); s.on('close', () => all.delete(s)); s.on('message', b => { const t = b[0] >> 4; if (t === 1) s.send(Buffer.from([0x20, 2, 0, 0])); if (t === 8) s.send(Buffer.from([0x90, 3, 0, 1, 0])); if (t === 12) s.send(Buffer.from([0xd0, 0])); if (t === 3) for (const o of all) o.send(b); }); });
  await new Promise(r => w.on('listening', r)); q = '?relay=ws://127.0.0.1:' + w.address().port; }
const t = await open(Array.from({ length: n }, () => [700, 500]), q), [a, b, ...rest] = t.pages, c = rest[0], names = ['Tom', 'דנה', 'Gil', 'Maximilian X', 'Noa', 'Adam', 'Lia', 'Omer'];
const txt = (p, s) => p.$eval(s, e => e.textContent), scr = (p, s) => p.waitForFunction(s => document.body.dataset.screen === s, { timeout: 15000 }, s), t0 = Date.now(), step = s => console.log(((Date.now() - t0) / 1000).toFixed(1), s);
for (let i = 0; i < n; i++) await t.pages[i].type('#name', names[i]);
await a.click('#create'); await scr(a, 'lobby'); const code = await txt(a, '#roomcode'); assert.match(code, /^\d{5}$/);
for (const p of t.pages.slice(1)) { await p.type('#code', code); await p.click('#joinform button'); }
await a.waitForFunction(n => document.querySelectorAll('#players li').length === n && !document.querySelector('#start').disabled, { timeout: 25000 }, n); step('all in the room');
await b.waitForFunction(() => document.querySelectorAll('#players li').length > 1); assert(await b.$eval('#start', e => e.hidden)); assert.match(await txt(b, '#lobbynote'), /Tom/); if (!real && n === 2) await a.screenshot({ path: 'tests/out/lobby.png' });
const calm = p => p.evaluate(() => overload.engine.calm());
await a.click('#start'); for (const p of t.pages) await scr(p, 'play'); await wait(3300); for (const p of t.pages) await calm(p); step('flying');
// Tom does a special task; exactly one attack arrives at exactly one rival
await a.evaluate(() => { const e = overload.engine; const k = e.make('knob', 'gold', { attack: 'leak' }); e.set('knob', k.want); }); const s = Date.now();
await Promise.any(t.pages.slice(1).map(p => p.waitForFunction(() => overload.engine.tasks.some(k => k.source === 'attack'), { timeout: 8000, polling: 20 }))); step('attack arrived after ' + (Date.now() - s) + ' ms, half a second of it is the flight');
await wait(2500); let got = 0; for (const p of t.pages) got += await p.evaluate(() => overload.engine.tasks.filter(k => k.source === 'attack').length); assert.equal(got, 1);
for (const p of t.pages) await calm(p);
// a miss costs one life, and the others see it
await b.evaluate(() => { overload.engine.make('knob', 'normal').left = 0.01; }); await b.waitForFunction(() => overload.engine.lives === 2 && document.querySelectorAll('#lives .gone').length === 1); assert.equal(await scr(b, 'play').then(() => 1), 1);
for (const p of t.pages) if (p !== b) await p.waitForFunction(() => [...overload.round.rivals.values()].filter(r => r.lives === 2).length === 1, { timeout: 3000 }); step('one miss: a life less, seen by all, still flying');
if (n > 2) { await wait(500); await a.screenshot({ path: 'tests/out/duel' + n + '.png' }); const col = await Promise.all(t.pages.map(p => p.evaluate(() => [...overload.round.rivals.values()].map(r => r.name + r.color)))); assert.equal(new Set(col.flat()).size, n); }
// the break: one picks, the others are waited for, then all start together with their own picks
await Promise.all(t.pages.map(p => p.evaluate(() => { overload.engine.roundLeft = 0.01; }))); for (const p of t.pages) await p.waitForFunction(() => 'rest' in document.body.dataset);
await a.click('[data-pick=blackout]'); await wait(700); assert.match(await txt(a, '#restnote'), /Waiting for/); for (const p of t.pages.slice(1)) { await p.click('[data-pick=surge]'); await p.click('[data-pick=virus]'); } const r0 = Date.now();
for (const p of t.pages) await p.waitForFunction(() => overload.engine.round === 2 && !overload.engine.resting && !('rest' in document.body.dataset), { timeout: 4000 }); assert.deepEqual(await Promise.all(t.pages.map(p => p.evaluate(() => overload.engine.plan))), t.pages.map((_, i) => i ? 'virus' : 'blackout')); step('break: all picked, next round after ' + (Date.now() - r0) + ' ms'); for (const p of t.pages) await calm(p);
// somebody does not pick: the time runs out by itself; an attack during the break comes after it
await Promise.all(t.pages.map(p => p.evaluate(() => { overload.engine.roundLeft = 0.01; }))); await wait(300); await b.evaluate(() => { const o = overload, r = [...o.round.rivals.values()][0]; r.alive && o.room.on('atk', { f: r.id, r: o.round.id, to: o.room.id, a: 'blackout' }); }); await Promise.all(t.pages.map(p => p.evaluate(() => { overload.round.rest = 0.4; })));
await b.waitForFunction(() => overload.engine.round === 3 && overload.engine.tasks.filter(k => k.source === 'attack').length === 2, { timeout: 4000 }); assert.equal(await b.evaluate(() => overload.engine.plan), 'virus'); step('no pick keeps the last one; an attack waited for the round'); for (const p of t.pages) await calm(p);
const fall = p => p.evaluate(() => { const e = overload.engine; e.lives = 1; e.make('knob', 'normal').left = 0.01; });
for (const [i, p] of rest.entries()) { await fall(p); await scr(p, 'result'); await wait(200); assert.equal((await p.$$('#ranks .hearts')).length, n - 1 - i); assert.match(await txt(p, '#why'), new RegExp('You came ' + (n - i) + '.. of ' + n)); assert.equal(await a.evaluate(() => document.body.dataset.screen), 'play'); step(names[i + 2] + ' is out, ' + (n - 1 - i) + ' go on'); }
if (n > 2) await c.screenshot({ path: 'tests/out/watch' + n + '.png' });
await fall(b); await scr(b, 'result'); await scr(a, 'result'); await wait(300);
assert.equal(await txt(a, '#verdict'), 'You win'); assert.equal(await txt(b, '#verdict'), 'You are out'); assert.match(await b.$eval('#ranks .first', e => e.textContent), /Tom/); for (const c of rest) assert.match(await c.$eval('#ranks .first', e => e.textContent), /Tom/); step('Tom wins on every screen');
// both fall almost together: exactly one winner, the later one
await a.waitForFunction(() => !document.querySelector('#again').disabled, { timeout: 12000 }); await a.click('#again'); for (const p of t.pages) await scr(p, 'play'); await wait(3300); for (const p of t.pages) await calm(p);
for (const c of rest) { await fall(c); await wait(300); } await Promise.all([a, b].map(p => p.evaluate(() => { const e = overload.engine; e.lives = 1; e.make('knob', 'normal').left = 0; e.t = 9; e.tick(0); }))).catch(() => {}); await scr(a, 'result'); await scr(b, 'result'); await wait(2600);
const v = [await txt(a, '#verdict'), await txt(b, '#verdict')], first = [await a.$eval('#ranks .first b', e => e.textContent), await b.$eval('#ranks .first b', e => e.textContent)]; step('fell together: ' + v + ' | first: ' + first); assert.equal(v.filter(x => x === 'You win').length, 1);
// the leader leaves in the middle of a round
await a.waitForFunction(() => !document.querySelector('#again').disabled, { timeout: 12000 }); await a.click('#again'); for (const p of t.pages) await scr(p, 'play'); await wait(3300); for (const p of t.pages) await calm(p); for (const c of rest) { await fall(c); await wait(300); }
await a.goto('about:blank'); await scr(b, 'result'); assert.equal(await txt(b, '#verdict'), 'You win'); assert(!(await b.$eval('#again', e => e.hidden))); step('leader left: the other wins and leads');
console.log(process.argv[2] || 'two', 'ok; errors', t.errors); await t.close(); process.exit(t.errors.length ? 1 : 0);
