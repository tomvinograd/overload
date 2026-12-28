import test from 'node:test'; import assert from 'node:assert';
import { Engine, Bot, ATTACKS, CONTROLS, LEVELS } from '../src/engine.js';
const run = (e, s) => { for (let i = 0; i < s * 50; i++) e.tick(0.02); };
const only = c => { const e = new Engine(); e.nextSpawn = e.nextGold = 1e9; return e; };

test('a task left alone ends the round', () => { const e = new Engine(); run(e, 15); assert(e.dead && e.killer.source !== 'gold'); });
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
