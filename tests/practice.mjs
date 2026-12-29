// Single player practice with real touches: the whole lesson, one task picked by hand, all together, and the way out.
import { open, wait, hands, relay } from './lib.mjs'; import assert from 'node:assert';
const S = { desk: [1440, 810], land: [800, 360, 1], port: [393, 851, 1], small: [360, 640, 1] }, only = process.argv[2] || 'port';
const t = await open([S[only]], await relay()), p = t.pages[0], shot = n => p.screenshot({ path: `tests/out/${only}-${n}.png` }), h = await hands(p, only !== 'desk');
const screen = () => p.evaluate(() => document.body.dataset.screen), text = q => p.$eval(q, e => e.innerText.replace(/\s+/g, ' '));
const next = () => p.waitForFunction(() => { const e = overload.engine; return e && (e.over || (overload.view.live && e.tasks.length)); }, { polling: 30, timeout: 6000 });
const now = () => p.evaluate(() => { const e = overload.engine, k = e.tasks[0]; return { over: e.over, loose: e.broken.size, lesson: k?.lesson, id: k?.id, kind: k?.kind, want: k?.want, free: k?.free, ctl: { ...e.ctl }, left: k?.left, done: e.done, only: e.only }; });
const start = async mode => { if (await screen() === 'menu') await p.click('#practice'); await wait(150); await p.click(`[data-mode=${mode}]`); };
const does = async k => { if (k.loose) { await wait(700); await h.work('fix', k); await p.waitForFunction(() => !overload.engine.broken.size, { polling: 30, timeout: 3000 }); } await wait(80); await h.work(k.kind, k); await p.waitForFunction(d => overload.engine.done > d, { polling: 30, timeout: 3000 }, k.done).catch(async () => { await shot('stuck'); throw Error('not done: ' + JSON.stringify([k, await now()])); }); };
const seen = [];
await wait(400); await shot('menu'); await p.click('#computer'); await wait(250); await shot('level'); await p.click('#chooseback'); await p.click('#practice'); await wait(250); await shot('choose');

await start('learn');
for (let i = 0; i < 40; i++) {
  await next(); const k = await now(); if (k.over) break; seen.push((k.lesson || k.kind) + (k.free ? '' : '!'));
  if (seen.length === 1) { await wait(500); await shot('learn1'); } if (k.free && ['seq', 'rocks', 'fix'].includes(k.lesson || k.kind)) { await wait(700); await shot('learn-' + (k.lesson || k.kind)); }
  await does(await now());
}
assert.equal(seen.length, 22, seen.join()); await p.waitForFunction(() => document.body.dataset.screen === 'report'); await wait(200); await shot('report'); console.log('learned:', await text('#report'));

await p.click('#more'); await start('one'); await p.waitForFunction(() => overload.view.live); await wait(350); await shot('one-pick'); assert.equal((await now()).kind, undefined);
let q = await h.at('slider', 0, 0); await h.ev('d', q.x, q.y); await h.ev('u', q.x, q.y);
for (let i = 0; i < 5; i++) { await next(); const k = await now(); assert.equal(k.only, 'slider'); if (i === 1) { await wait(200); await shot('one'); } await does(await now()); }
// The window: rocks
const y = await p.evaluate(() => (Math.max(...['#cards', '#tip'].map(q => document.querySelector(q).getBoundingClientRect().bottom)) + parseFloat(document.body.style.getPropertyValue('--sill'))) / 2); await wait(100);
await p.waitForFunction(() => !overload.engine.broken.size, { timeout: 9000 }); await h.ev('d', S[only][0] / 2, y); await h.ev('u', S[only][0] / 2, y); await next(); assert.equal((await now()).kind, 'rocks'); await does(await now());
await p.click('#stop'); await wait(200); console.log('one task:', await text('#report'));

// Nobody at the controls: it never ends, and nothing says a life was lost.
await p.click('#more'); await start('all'); await next(); await p.evaluate(() => { overload.engine.t = 60; overload.engine.tasks[0].left = 2; }); await wait(9000); await shot('all'); const s = await p.evaluate(() => ({ missed: overload.engine.missed, dead: overload.engine.dead, lives: getComputedStyle(document.querySelector('#lives')).display })); assert(s.missed > 0 && !s.dead && s.lives === 'none', JSON.stringify(s));
// No loose part ever hides behind the Finish button.
const under = await p.evaluate(async () => { const { engine: e, view: v } = overload; e.calm(); for (const c of ['knob', 'throttle', 'slider', 'switches', 'seq', 'wheel', 'button']) e.snap(c); const b = document.querySelector('#stop').getBoundingClientRect(); let n = 0; for (let i = 0; i < 1500; i++) { v.drift(0.05); if (i > 60) for (const { from: f } of v.partSpots()) if (f.x < b.right && f.y > b.top) n++; } return n; }); assert.equal(under, 0);
await wait(300); await shot('parts'); await p.click('#stop'); await wait(200); await shot('report-missed'); console.log('all:', await text('#report')); await p.click('#reporthome'); await wait(200); assert.equal(await screen(), 'menu');
// Then a real flight still has its hearts and no Finish button.
await p.click('#computer'); await p.click('[data-level=easy]'); await wait(600); const g = await p.evaluate(() => [getComputedStyle(document.querySelector('#lives')).display, getComputedStyle(document.querySelector('#stop')).display, getComputedStyle(document.querySelector('#tip')).display]); assert.deepEqual(g, ['flex', 'none', 'none']);
console.log(only, 'practice ok, errors', t.errors); await t.close(); process.exit(t.errors.length ? 1 : 0);
