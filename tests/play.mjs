// Plays every kind of task with a real mouse / real touches, through the screen.
import { open, wait, hands } from './lib.mjs';
const mode = process.argv[2], t = await open([mode === 'touch' ? [393, 851, 1] : mode === 'land' ? [800, 360, 1] : [1440, 810]]), p = t.pages[0], bad = [];
const touch = mode !== 'mouse', { ev, work } = await hands(p, touch);
const OFF = { knob: 0, throttle: 0, slider: 0, switches: 0, seq: 0, wheel: 0, button: 0 };
await p.click('#computer'); await p.click('[data-level=hard]'); await wait(3500);
await p.evaluate(() => { const o = overload; o.round.bot.tick = () => {}; const e = o.engine; e.calm(); });
const kinds = ['knob', 'throttle', 'slider', 'switches', 'seq', 'wheel', 'mash', 'hold', 'plug', 'rocks', ...Object.keys(OFF).map(c => 'fix ' + c)];
for (const kind of kinds) for (let n = 0; n < 2; n++) {
  const k = await p.evaluate(kind => { const e = overload.engine; for (const k of [...e.tasks]) e.drop(k); e.nextSpawn = e.nextGold = 1e9; const fix = kind.startsWith('fix '), c = { mash: 'button', hold: 'button' }[kind] || kind.replace('fix ', ''); if (fix) { e.snap(c); return { done: -1 }; } let k; do { if (k) e.drop(k); k = e.make(c, 'normal'); } while (!fix && k.kind !== kind); k.left = k.total = 60; window.T = k; return { want: k.want, ctl: { ...e.ctl }, done: e.done }; }, kind);
  await wait(60); const s = Date.now();
  await work(kind, k, n);
  if (kind.startsWith('fix ')) { await wait(500 + n * 500); if (!n) await p.screenshot({ path: `tests/out/${mode}-${kind.replace(' ', '-')}.png` }); let q; // the part floats: on a slow computer the first grab can miss it
    for (let i = 0; i < 5; i++) { q = await p.evaluate(() => overload.view.partSpots()[0]); await ev('d', q.from.x, q.from.y); if (await p.evaluate(() => [...overload.view.parts.values()].some(x => x.held))) break; await ev('u', q.from.x, q.from.y); }
    for (let i = 1; i < 9; i++) { await ev('m', q.from.x + (q.to.x - q.from.x) * i / 8, q.from.y + (q.to.y - q.from.y) * i / 8); if (i === 4 && !n) { await wait(60); await p.screenshot({ path: `tests/out/${mode}-carry.png` }); } } await ev('u', q.to.x, q.to.y); }
  const ok = await p.waitForFunction(d => d < 0 ? !overload.engine.broken.size && !overload.view.parts.size : overload.engine.done === d + 1, { timeout: 2500, polling: 30 }, k.done).then(() => true, () => false);
  if (!ok) { bad.push(kind); console.log(kind, await p.evaluate(() => ({ prog: T.prog, want: T.want, left: T.left, ctl: overload.engine.ctl, rocks: overload.view.rockSpots(), parts: overload.view.partSpots(), dead: overload.engine.dead }))); await p.evaluate(() => { overload.engine.drop(T); for (const q of overload.engine.broken.values()) overload.engine.attach(q); }); }
}
console.log(mode, bad.length ? 'NOT DONE: ' + bad : 'all ' + kinds.length + ' kinds done twice', 'errors', t.errors); await t.close(); process.exitCode = bad.length || t.errors.length ? 1 : 0;
