import test from 'node:test'; import assert from 'node:assert';
import { Engine, Bot, ATTACKS, CONTROLS, LEVELS, PARTS, LIVES } from '../src/engine.js';
const run = (e, s) => { for (let i = 0; i < s * 50; i++) e.tick(0.02); };
const only = c => { const e = new Engine(); e.calm(); return e; };

test('nobody at the controls: three lives go, then the round ends', () => { const e = new Engine(); let hurt = 0; e.on = t => { if (t === 'hurt') hurt++; }; run(e, 60); assert(e.dead && e.killer.source !== 'gold'); assert.equal(hurt, LIVES - 1); assert.equal(e.lives, 0); });
test('tasks that run out together cost one life, and the rest get time', () => {
  const e = only(), a = e.make('knob', 'normal'), b = e.make('wheel', 'normal'), c = e.make('seq', 'normal'); a.left = b.left = c.left = 0.01; e.tick(0.02);
  assert.equal(e.lives, 2); assert(!e.dead && !e.tasks.includes(a) && b.left > 2.9 && c.left > 2.9); });
test('loose part: the control does nothing until it is attached', () => {
  for (const c in PARTS) for (let n = 0; n < 20; n++) { const e = only(), k = e.make(c, 'normal', { fix: true }); assert.equal(k.kind, 'fix');
    for (let i = 0; i < 4; i++) { e.color(i); e.turn(9); e.hold('button', true); e.hold('button', false); e.tick(0.4); } assert.equal(e.done, 0, c); e.attach(k); e.attach(k); assert.equal(e.done, 1); } });
test('parts break off by themselves, on a free control', () => { const e = new Engine(); let n = 0; e.on = (t, k) => { if (t === 'task') { if (k.fix) n++; assert.equal(new Set(e.tasks.map(x => x.control)).size, e.tasks.length); } };
  for (let i = 0; i < 3000; i++) { e.tick(0.02); for (const k of [...e.tasks]) if (k.total - k.left > 1.5) e.finish(k); } assert(!e.dead && n >= 4 && n <= 12, 'broke ' + n); });
test('hull breach breaks a part, also when many come', () => { const e = only(); for (let i = 0; i < 9; i++) e.attacked('fix', 'x'); assert.equal(e.tasks.filter(k => k.kind === 'fix').length, 7); assert.equal(e.waiting.length, 2); });
test('a gold task left alone does not', () => { const e = only(); e.make('knob', 'gold', { attack: 'seq' }); run(e, 20); assert(!e.dead && !e.tasks.length); });
test('knob: passing over is not enough, letting go is', () => {
  const e = only(), k = e.make('knob', 'normal'); e.hold('knob', true); e.set('knob', k.want); e.tick(0.02); assert(e.tasks.length);
  e.hold('knob', false); e.tick(0.02); assert(!e.tasks.length && e.done === 1); });
test('every control can be done', () => {
  for (const c of CONTROLS) for (const src of ['normal', 'gold', 'attack']) for (let n = 0; n < 30; n++) {
    const e = only(), k = e.make(c, src, { attack: 'seq' }); e.tick(0.01); assert(e.tasks.length, c + ' starts not done');
    if (c in e.ctl && c !== 'switches') e.set(c, k.want);
    if (c === 'switches') for (let i = 0; i < 4; i++) if ((k.want ^ e.ctl.switches) >> i & 1) e.toggle(i);
    if (c === 'seq') k.want.slice().forEach(i => e.color(i));
    if (c === 'wheel') for (let i = 0; i < 100; i++) e.turn(-0.3);
    if (c === 'button') { if (k.kind === 'mash') for (let i = 0; i < k.want; i++) { e.hold('button', true); e.hold('button', false); } else { e.hold('button', true); run(e, k.want + 0.1); } }
    if (c === 'rocks') for (let i = 0; i < k.want; i++) e.rock();
    e.tick(0.01); assert.equal(e.done, 1, c + k.kind);
  } });
test('wrong color starts the row again', () => { const e = only(), k = e.make('seq', 'normal'); k.want = [0, 1, 2]; e.color(0); e.color(3); assert.equal(k.prog, 0); e.color(0); e.color(0); assert.equal(k.prog, 1); });
test('attacks: one task per control, none lost', () => {
  const e = only(); let n = 0; e.on = t => { if (t === 'task') n++; };
  for (let i = 0; i < 12; i++) e.attacked('rocks', 'x');
  assert.equal(n, 9); assert.equal(new Set(e.tasks.map(k => k.control)).size, 9); assert.equal(e.waiting.length, 3); });
test('unknown attack is harmless', () => { const e = only(); e.attacked('__proto__', 'x'); assert.equal(e.tasks.length, 1); });

test('length of rounds', () => {
  // A person = the bot with that many seconds per task. Alone, and two of the same against each other.
  const show = a => { a.sort((x, y) => x - y); return [0.1, 0.5, 0.9].map(q => Math.round(a[Math.floor(q * a.length)])).join(' / '); };
  for (const l in LEVELS) {
    const solo = [], duel = [];
    for (let n = 0; n < 300; n++) { const b = new Bot(l); while (!b.dead) b.tick(0.04); solo.push(b.t);
      let a, c; a = new Bot(l, t => t === 'attack' && c.attacked()); c = new Bot(l, t => t === 'attack' && a.attacked());
      while (!a.dead && !c.dead) { a.tick(0.04); c.tick(0.04); } duel.push(a.t); }
    console.log(l, 'alone', show(solo), ' duel', show(duel), 'seconds (10% / half / 90%)');
  } });
