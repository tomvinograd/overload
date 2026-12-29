import test from 'node:test'; import assert from 'node:assert';
import { Flight, FLIGHTS, FAR, HULL, autopilot } from '../src/flight.js';
const seeded = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fly = (level, seed, hands, most = 120) => { const log = [], e = new Flight(level, (t, x) => log.push([t, x]), seeded(seed)); while (!e.over && e.t < most) { hands?.(e); e.step(1 / 60); } return { e, log }; };
const middle = l => l.sort((a, b) => a - b)[l.length >> 1];
const empty = () => { const e = new Flight('normal', () => {}, seeded(1)); e.rocks = []; e.aim = () => {}; e.ringIn = 1e9; return e; };

test('the buttons steer the way they point', () => {
  const run = key => { const e = empty(); e.keys[key] = true; e.tick(0.25); e.tick(0.25); return e; };
  const l = run('left'), r = run('right'), u = run('up'), d = run('down');
  assert(l.f.x < -0.05 && l.roll > 0.4, 'left'); assert(r.f.x > 0.05 && r.roll < -0.4, 'right'); assert(u.f.y > 0.1, 'up'); assert(d.f.y < -0.1, 'down');
  assert(run('boost').speed > FLIGHTS.normal.speed * 1.2); assert(run('brake').speed < FLIGHTS.normal.speed * 0.8);
});
test('letting go levels the wings, and the nose never flips over', () => { const e = empty(); e.keys.left = e.keys.up = true; for (let i = 0; i < 40; i++) e.tick(0.1); assert(e.pitch < 1.1); e.keys.left = e.keys.up = false; for (let i = 0; i < 20; i++) e.tick(0.1); assert(Math.abs(e.roll) < 0.01); });
test('across() is to the right and up at any heading', () => { const e = empty(); for (const [y, p] of [[0, 0], [1, 0.5], [3, -0.8]]) { e.yaw = y; e.pitch = p; e.look(); const [a, b] = e.across(), f = e.f, c = { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x }; for (const i of 'xyz') assert(Math.abs(c[i] + f[i]) < 1e-9); } });
test('a rock costs one life, then a short safe time; the third ends the flight', () => {
  const log = [], e = new Flight('normal', t => log.push(t), seeded(2)), put = () => { Object.assign(e.rocks[0], { x: 0, y: 0, z: -3, r: 5 }); e.step(1 / 60); };
  e.ringIn = 1e9; put(); assert.equal(e.lives, HULL); e.safe = 0; put(); assert.equal(e.lives, 2); put(); assert.equal(e.lives, 2); e.safe = 0; put(); e.safe = 0; put(); assert(e.over); assert.deepEqual(log.filter(t => t === 'hit').length, 3); assert.equal(log.at(-1), 'dead');
});
test('a ring gives a life back, never more than the hull holds; missing one is free', () => {
  const log = [], e = empty(); e.event = (t, x) => log.push([t, x]); const gate = x => { e.ring = { x, y: 0, z: -0.5, nx: 0, ny: 0, nz: -1 }; e.step(1 / 60); assert.equal(e.ring, null); };
  e.lives = 2; gate(3); assert.equal(e.lives, 3); gate(3); assert.equal(e.lives, 3); gate(40); assert.equal(e.lives, 3); assert.deepEqual(log, [['ring', true], ['ring', false]]);
});
test('rocks stay around the ship, and none shows up in its face', () => { const e = new Flight('hard', () => {}, seeded(5)); let old = new Map(); for (let i = 0; i < 3000 && !e.over; i++) { autopilot(e); e.lives = 3; e.step(1 / 60); for (const q of e.rocks) { const d = Math.hypot(q.x, q.y, q.z), o = old.get(q); assert(d <= FAR * 1.01); if (o !== undefined && Math.abs(d - o) > 20) assert(d > FAR * 0.9, 'came in at ' + d); old.set(q, d); } } });
test('hands off ends; steering lasts longer; harder is harder', () => {
  const out = {}; for (const l of Object.keys(FLIGHTS)) { const idle = middle(Array.from({ length: 7 }, (_, i) => fly(l, i + 1).e.t)), good = middle(Array.from({ length: 7 }, (_, i) => fly(l, i + 1, autopilot).e.t)); out[l] = [Math.round(idle), Math.round(good)]; }
  console.log('seconds until the end, [hands off, simple pilot]:', JSON.stringify(out)); for (const l in out) assert(out[l][0] < 120 && out[l][1] > out[l][0] * 1.5, l); assert(out.easy[0] > out.hard[0]);
});
