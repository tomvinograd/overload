// Plays every kind of task with a real mouse / real touches, through the screen.
import { open, wait } from './lib.mjs';
const mode = process.argv[2], t = await open([mode === 'touch' ? [393, 851, 1] : mode === 'land' ? [800, 360, 1] : [1440, 810]]), p = t.pages[0], bad = [];
const cdp = await p.createCDPSession(), touch = mode !== 'mouse';
const ev = async (type, x, y) => touch ? cdp.send('Input.dispatchTouchEvent', { type: { d: 'touchStart', m: 'touchMove', u: 'touchEnd' }[type], touchPoints: type === 'u' ? [] : [{ x, y }] }) : cdp.send('Input.dispatchMouseEvent', { type: { d: 'mousePressed', m: 'mouseMoved', u: 'mouseReleased' }[type], x, y, button: 'left', buttons: type === 'u' ? 0 : 1, clickCount: 1 });
const at = (k, x, y) => p.evaluate((k, x, y) => overload.view.spot(k, x, y), k, x, y);
const path = async (k, pts) => { let q; for (let i = 0; i < pts.length; i++) { q = await at(k, ...pts[i]); await ev(i ? 'm' : 'd', q.x, q.y); } await ev('u', q.x, q.y); };
const tap = async (k, x, y) => { const q = await at(k, x, y); await ev('d', q.x, q.y); await ev('u', q.x, q.y); };
const arc = (cy, r, a, b) => Array.from({ length: 1 + Math.max(4, Math.ceil(Math.abs(b - a) / 0.35)) }, (_, i, ) => { const n = Math.max(4, Math.ceil(Math.abs(b - a) / 0.35)), q = a + (b - a) * i / n; return [Math.sin(q) * r, cy + Math.cos(q) * r]; });
const OFF = { knob: 0, throttle: 0, slider: 0, switches: 0, seq: 0, wheel: 0, button: 0 };
const COL = [-0.57, -0.19, 0.19, 0.57];
await p.click('[data-level=hard]'); await wait(3500);
await p.evaluate(() => { const o = overload; o.round.bot.tick = () => {}; const e = o.engine; e.calm(); });
const kinds = ['knob', 'throttle', 'slider', 'switches', 'seq', 'wheel', 'mash', 'hold', 'plug', 'rocks', ...Object.keys(OFF).map(c => 'fix ' + c)];
for (const kind of kinds) for (let n = 0; n < 2; n++) {
  const k = await p.evaluate(kind => { const e = overload.engine; e.nextSpawn = e.nextGold = 1e9; const fix = kind.startsWith('fix '), c = { mash: 'button', hold: 'button' }[kind] || kind.replace('fix ', ''); let k; do { if (k) e.drop(k); k = e.make(c, 'normal', fix ? { fix } : {}); } while (!fix && k.kind !== kind); window.T = k; return { want: k.want, ctl: { ...e.ctl }, done: e.done }; }, kind);
  await wait(60); const s = Date.now();
  if (kind === 'knob') { const s = Math.PI / 5.4; await path('knob', arc(-0.04, 0.3, 0.5, 0.5 + (k.want - k.ctl.knob) * s)); }
  if (kind === 'throttle') { const d = (k.want - k.ctl.throttle) * 0.16, y = d > 0 ? -0.35 : 0.35; await path('throttle', [[0, y], [0, y + d / 2], [0.1, y + d]]); }
  if (kind === 'slider') { const d = (k.want - k.ctl.slider) * 1.2 / 7, x = d > 0 ? -0.65 : 0.65; await path('slider', [[x, 0], [x + d / 2, 0], [x + d, 0]]); }
  if (kind === 'switches') for (let i = 0; i < 4; i++) if ((k.want ^ k.ctl.switches) >> i & 1) await tap('switches', COL[i], 0);
  if (kind === 'seq') for (const i of k.want) await tap('seq', COL[i], -0.1);
  if (kind === 'wheel') await path('wheel', arc(-0.05, 0.3, 0, (n ? -1 : 1) * (k.want * 6.29 + 0.4)));
  if (kind === 'mash') for (let i = 0; i < k.want; i++) await tap('button', 0, 0);
  if (kind === 'hold') { const q = await at('button', 0, 0); await ev('d', q.x, q.y); await wait(k.want * 1000 + 120); await ev('u', q.x, q.y); }
  if (kind === 'plug') await path('plug', [[COL[k.ctl.plug], 0.06], [0, 0], [COL[k.want], 0.06]]);
  if (kind === 'rocks') { await p.waitForFunction(() => [...overload.view.rocks.values()].every(r => r.t > 0.6), { polling: 30 }); for (let i = 0; i < 12; i++) { const r = await p.evaluate(() => overload.view.rockSpots()); if (!r.length) break; await ev('d', r[0].x, r[0].y); await ev('u', r[0].x, r[0].y); await wait(20); } }
  if (kind.startsWith('fix ')) { await wait(500 + n * 500); if (!n) await p.screenshot({ path: `tests/out/${mode}-${kind.replace(' ', '-')}.png` }); const q = await p.evaluate(() => overload.view.partSpots()[0]);
    await ev('d', q.from.x, q.from.y); for (let i = 1; i < 9; i++) { await ev('m', q.from.x + (q.to.x - q.from.x) * i / 8, q.from.y + (q.to.y - q.from.y) * i / 8); if (i === 4 && !n) { await wait(60); await p.screenshot({ path: `tests/out/${mode}-carry.png` }); } } await ev('u', q.to.x, q.to.y); }
  const ok = await p.waitForFunction(d => overload.engine.done === d + 1, { timeout: 2500, polling: 30 }, k.done).then(() => true, () => false);
  if (!ok) { bad.push(kind); console.log(kind, await p.evaluate(() => ({ prog: T.prog, want: T.want, left: T.left, ctl: overload.engine.ctl, rocks: overload.view.rockSpots(), parts: overload.view.partSpots(), dead: overload.engine.dead }))); await p.evaluate(() => overload.engine.drop(T)); }
}
console.log(mode, bad.length ? 'NOT DONE: ' + bad : 'all ' + kinds.length + ' kinds done twice', 'errors', t.errors); await t.close(); process.exitCode = bad.length || t.errors.length ? 1 : 0;
