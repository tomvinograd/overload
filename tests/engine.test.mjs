import test from 'node:test'; import assert from 'node:assert';
import { Engine, Practice, LESSONS, Bot, seconds, ATTACKS, CONTROLS, LEVELS, PARTS, LIVES, ROUND_SECONDS } from '../src/engine.js';
const run = (e, s) => { for (let i = 0; i < s * 50; i++) { e.tick(0.02); if (e.resting) e.next('jam'); } };
const only = c => { const e = new Engine(); e.calm(); return e; };

test('nobody at the controls: three lives go, then the round ends', () => { const e = new Engine(); let hurt = 0; e.on = t => { if (t === 'hurt') hurt++; }; run(e, 60); assert(e.dead && e.killer.source !== 'gold'); assert.equal(hurt, LIVES - 1); assert.equal(e.lives, 0); });
test('tasks that run out together cost one life, and the rest get time', () => {
  const e = only(), a = e.make('knob', 'normal'), b = e.make('wheel', 'normal'), c = e.make('seq', 'normal'); a.left = b.left = c.left = 0.01; e.tick(0.02);
  assert.equal(e.lives, 2); assert(!e.dead && !e.tasks.includes(a) && b.left > 2.9 && c.left > 2.9); });
test('loose part: no task and no harm by itself', () => { for (const c in PARTS) { const e = only(); e.snap(c); e.snap(c); assert.equal(e.broken.size, 1); run(e, 60); assert(!e.tasks.length && e.lives === LIVES && !e.done && e.broken.has(c)); } });
test('loose part: a task that needs it gets more time, and the control does nothing until it is attached', () => {
  for (const c in PARTS) for (let n = 0; n < 20; n++) { const e = only(); e.snap(c); const k = e.make(c, 'normal', { needs: true }), p = e.broken.get(c), ctl = JSON.stringify(e.ctl); assert(k.total > seconds(k.kind, 0) + 2); for (const v of [0, 1, 2, 3, 4, 5, 6, 7, 8]) e.set(c, v); e.toggle(c === 'switches' ? p.part : 0); if (c === 'switches' || c in e.ctl) assert.equal(JSON.stringify({ ...e.ctl, ...(c === 'switches' ? {} : { switches: JSON.parse(ctl).switches }) }), ctl);
    for (let i = 0; i < 4; i++) { e.color(i); e.turn(9); e.hold('button', true); e.hold('button', false); e.tick(0.4); } assert.equal(e.done, 0, c); e.attach(p); e.attach(p); assert(!e.done && !e.broken.size && e.tasks.includes(k)); if (k.kind === 'mash') { for (let i = 0; i < k.want; i++) e.hold('button', true); assert.equal(e.done, 1); } } });
test('a color or a switch that is off stops only the tasks that need it', () => { for (let part = 0; part < 4; part++) {
  const e = only(); e.snap('seq'); e.broken.get('seq').part = part; const k = e.make('seq', 'normal'), a = (part + 1) % 4, b = (part + 2) % 4; k.want = [a, b, a]; assert(!e.blocked(k)); e.color(a); e.color(part); assert.equal(k.prog, 1, 'the missing button does nothing'); e.tick(0.02); e.color(b); e.color(a); assert.equal(e.done, 1); assert(e.broken.has('seq'), 'and it may stay off');
  const n = e.make('seq', 'normal'); n.want = [a, part, b]; assert(e.blocked(n)); e.color(a); e.color(part); e.tick(0.02); assert.equal(n.prog, 1); e.attach(e.broken.get('seq')); assert(!e.blocked(n)); e.color(part); e.color(b); assert.equal(e.done, 2);
  const s = only(); s.snap('switches'); s.broken.get('switches').part = part; const w = s.make('switches', 'normal'); w.want = s.ctl.switches ^ (1 << a); assert(!s.blocked(w)); s.toggle(part); s.toggle(a); s.tick(0.02); assert.equal(s.done, 1); const v = s.make('switches', 'normal'); v.want = s.ctl.switches ^ (1 << part); assert(s.blocked(v)); s.toggle(part); s.tick(0.02); assert.equal(s.done, 1); s.attach(s.broken.get('switches')); s.toggle(part); s.tick(0.02); assert.equal(s.done, 2);
} });
test('a breach always needs the part it broke', () => { for (let n = 0; n < 60; n++) { const e = only(); e.attacked('breach', 'x'); assert(e.tasks.every(k => e.blocked(k))); } });
test('parts break off by themselves, on a free control', () => { const e = new Engine(); let n = 0; e.on = (t, k) => { if (t === 'break') { n++; assert(!e.busy(k.control)); } if (t === 'task') { assert.equal(new Set(e.tasks.map(x => x.control)).size, e.tasks.length); } };
  for (let i = 0; i < 3000; i++) { e.tick(0.02); if (e.resting) e.next('jam'); for (const k of [...e.tasks]) if (k.total - k.left > 1.5) { const p = e.broken.get(k.control); if (p) e.attach(p); e.finish(k); } assert(e.broken.size <= 3); } assert(!e.dead && n >= 3 && n <= 14, 'broke ' + n); });
test('hull breach breaks a part, also when many come', () => { const e = only(); for (let i = 0; i < 9; i++) e.attacked('breach', 'x'); assert.equal(e.tasks.length, 7); assert.equal(e.broken.size, 7); assert.equal(e.waiting.length, 2); });
test('a gold task left alone does not', () => { const e = only(); e.make('knob', 'gold', { attack: 'virus' }); run(e, 20); assert(!e.dead && !e.tasks.length); });
test('knob: passing over is not enough, letting go is', () => {
  const e = only(), k = e.make('knob', 'normal'); e.hold('knob', true); e.set('knob', k.want); e.tick(0.02); assert(e.tasks.length);
  e.hold('knob', false); e.tick(0.02); assert(!e.tasks.length && e.done === 1); });
test('every control can be done', () => {
  for (const c of CONTROLS) for (const src of ['normal', 'gold', 'attack']) for (const attack in ATTACKS) for (let n = 0; n < 10; n++) {
    const e = only(), k = e.make(c, src, { attack }); e.tick(0.01); assert(e.tasks.length, c + ' starts not done');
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

test('rounds: tasks, a break, then the attack that was picked', () => {
  const e = new Engine(), golds = [], ev = []; e.on = (t, k) => { ev.push(t); if (t === 'task' && k.source === 'gold') golds.push(k.attack); };
  const fly = () => { for (let i = 0; i < 2000 && !e.resting; i++) { e.tick(0.02); for (const k of [...e.tasks]) if (k.total - k.left > 1.2) e.finish(k); } };
  fly(); assert(e.resting && !golds.length && !e.tasks.length && Math.abs(e.t - ROUND_SECONDS) < 0.1); const t = e.t; e.tick(5); assert.equal(e.t, t);
  e.attacked('blackout', 'x'); assert.equal(e.tasks.length, 0); e.next('meltdown'); assert.equal(e.round, 2); e.tick(0.02); assert.deepEqual(e.tasks.map(k => k.control), ['switches']); assert(e.fx.dark);
  fly(); assert(golds.length >= 2 && golds.every(a => a === 'meltdown'), golds.join()); e.next('nonsense'); assert.equal(e.plan, 'jam'); });
test('an attack not dealt with comes back after the break, others are cleared', () => { const e = only(); e.attacked('breach', 'x'); e.make('plug', 'normal'); e.roundLeft = 0.01; e.tick(0.02); assert(e.resting && !e.tasks.length); e.next('jam'); e.nextSpawn = 9; e.tick(0.02); assert.deepEqual(e.tasks.map(k => k.source + e.broken.has(k.control)), ['attacktrue']); assert.equal(e.broken.size, 1); });
test('harder levels: longer optional tasks, worse attacks', () => {
  for (const c of ['seq', 'wheel', 'rocks']) { const size = a => { const w = only().make(c, 'gold', { attack: a }).want; return w.length || w; }; assert(size('jam') < size('leak') && size('leak') < size('meltdown'), c); }
  const n = l => Object.values(ATTACKS).filter(a => a.level === l).map(a => a.gives.length + (a.fx ? 1 : 0)); assert.deepEqual([1, 2, 3].map(l => n(l).join()), ['1,1,1', '2,2,2', '2,3,3']); assert.equal(ATTACKS.virus.level, 3); });

const until = (e, f, s = 5) => { for (let i = 0; i < s * 50 && !f(); i++) e.tick(0.02); assert(f()); };
test('practice, learn: each task without a timer, then with one; a miss goes back a step', () => {
  const e = new Practice('learn', () => {}), seen = [];
  until(e, () => e.tasks.length); for (let i = 0; i < 5000; i++) e.tick(0.02); assert.equal(e.missed, 0); assert.equal(e.tasks.length, 1);
  e.finish(e.tasks[0]); until(e, () => e.tasks.length); assert(!e.tasks[0].free); until(e, () => e.missed === 1, 30); until(e, () => e.tasks.length); assert(e.tasks[0].free && e.tasks[0].kind === 'knob' && !e.dead);
  while (!e.over) { until(e, () => e.tasks.length); const k = e.tasks[0]; seen.push((k.lesson || k.kind) + (k.free ? '' : '!')); assert.equal(!!k.lesson, e.broken.size === 1); for (const p of e.broken.values()) e.attach(p); e.finish(k); }
  assert.deepEqual(seen, LESSONS.flatMap(k => [k, k + '!'])); e.tick(1); assert.equal(e.tasks.length, 0); });
test('practice, one: the picked control, faster while it goes well, its part breaks off now and then', () => {
  const e = new Practice('one', () => {}), kinds = [], total = []; e.tick(3); assert.equal(e.tasks.length, 0); e.choose('knob');
  for (let i = 0; i < 24; i++) { until(e, () => e.tasks.length); const k = e.tasks[0]; assert.equal(k.control, 'knob'); const p = e.broken.get('knob'); kinds.push(p ? 'fix' : k.kind); if (!p) total.push(k.total); else { e.choose('rocks'); assert.equal(e.only, 'knob'); e.attach(p); } e.finish(k); }
  assert.equal(kinds.filter(k => k === 'fix').length, 6); assert(total.at(-1) < total[0] * 0.6); until(e, () => e.tasks.length); e.choose('rocks'); until(e, () => e.tasks.length); assert(e.tasks[0].kind === 'rocks' && e.tasks[0].free); });
test('practice, all: hours of misses end nothing, and there is no break', () => { const e = new Practice('all', () => {}); let most = 0; for (let i = 0; i < 30000; i++) { e.tick(0.02); most = Math.max(most, e.tasks.length); } assert(!e.dead && !e.resting && e.lives === LIVES && e.missed > 50 && most >= 2 && e.t < 200, [e.missed, most, e.t].join()); });

test('length of rounds', () => {
  // A person = the bot with that many seconds per task. Alone, and two of the same against each other.
  const show = a => { a.sort((x, y) => x - y); return [0.1, 0.5, 0.9].map(q => Math.round(a[Math.floor(q * a.length)])).join(' / '); };
  for (const l in LEVELS) {
    const solo = [], duel = [], fly = bots => { let left = ROUND_SECONDS; while (!bots.some(b => b.dead)) { bots.forEach(b => b.tick(0.04)); if ((left -= 0.04) <= 0) { left = ROUND_SECONDS; bots.forEach(b => { b.rest(); b.next(); }); } } return bots[0].t; };
    for (let n = 0; n < 300; n++) { solo.push(fly([new Bot(l)])); const a = new Bot(l, (t, x) => t === 'attack' && c.attacked(x)), c = new Bot(l, (t, x) => t === 'attack' && a.attacked(x)); duel.push(fly([a, c])); }
    console.log(l, 'alone', show(solo), ' duel', show(duel), 'seconds (10% / half / 90%)');
  } });

import { Story } from '../src/engine.js'; import { CHAPTERS, CHOICE, TRIPS, ENDS, fill } from '../src/story.js'; import { flight } from './story-pace.mjs';
const FLIGHTS = [...CHAPTERS, ...Object.values(ENDS)];
test('campaign: only the controls of the chapter, the beats in order, and nothing after the end', () => { for (const c of FLIGHTS) for (let n = 0; n < 20; n++) {
  const said = [], late = []; let over = 0; const e = new Story(c, 1, (t, k) => { if (t === 'task') { assert(c.kit.includes(k.control), k.control); assert(c.breaks || !e.broken.size); assert(c.help || k.source !== 'gold'); if (over) late.push(k); } if (t === 'beat') said.push(k); if (t === 'arrived') over++; });
  for (let i = 0; i < 9000 && !over; i++) { e.tick(0.04); if (i % 40 === 0 && e.tasks.length) e.finish(e.tasks[0]); } for (let i = 0; i < 200; i++) e.tick(0.04);
  assert.equal(over, 1); assert(!late.length && !e.tasks.length && !e.dead && !Object.keys(e.fx).length); assert.deepEqual(said, c.beats.slice(0, said.length)); assert(said.length >= c.beats.length - 1, c.name + said.length); } });
test('campaign: help gives a life back, or full time; a failed try makes the next one easier', () => {
  const c = CHAPTERS[4], e = new Story(c, 1); e.nextSpawn = e.nextGold = e.nextBreak = 1e9; e.lives = 1; e.finish(e.make('knob', 'gold', { attack: 'jam' })); assert.equal(e.lives, 2); e.lives = 3;
  const k = e.make('plug', 'normal'); k.left = 0.5; e.finish(e.make('knob', 'gold', { attack: 'jam' })); assert.equal(e.lives, 3); assert.equal(k.left, k.total);
  const wins = ease => Array.from({ length: 150 }, () => flight(ENDS.home, 2.45, ease)).filter(x => x.won).length; const most = wins(2.2); assert(most > 95 && most > wins(1), String(most)); });
test('campaign: every page can be told', () => { for (const c of [...FLIGHTS, CHOICE, ...Object.values(TRIPS)]) for (const [, t] of [...(c.before || []), ...(c.after?.length ? c.after : []), ...(c.pages || [])]) { const s = fill(t, { y4: 11, y7: 30 }); assert(!/[{}]|undefined/.test(s) && s.length < 190, s); } assert.match(fill('{age7}', { y4: 11, y7: 30 }), /54/); });
