import test from 'node:test'; import assert from 'node:assert';
import * as THREE from 'three'; import { Flight, FLIGHTS, FAR, HULL, SHIP, autopilot, push, NEAR, GATE, reach, axisOf, angleOf } from '../src/flight.js'; import { stone } from '../src/sky.js';
const seeded = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fly = (level, seed, hands, most = 120) => { const log = [], e = new Flight(level, (t, x) => log.push([t, x]), seeded(seed)); while (!e.over && e.t < most) { hands?.(e); e.step(1 / 60); } return { e, log }; };
const middle = l => l.sort((a, b) => a - b)[l.length >> 1];
const empty = () => { const e = new Flight('normal', () => {}, seeded(1)); e.rocks = []; e.aim = () => {}; e.ringIn = 1e9; return e; };

test('the ship turns where the stick points', () => {
  const run = k => { const e = empty(); Object.assign(e.stick, k); e.tick(0.25); e.tick(0.25); return e; };
  assert(run({ x: 1 }).f.x > 0.1); assert(run({ x: 1 }).roll < -0.2); assert(run({ x: -1 }).f.x < -0.1); assert(run({ y: 1 }).f.y > 0.1); assert(run({ y: -1 }).f.y < -0.1); assert(run({ x: 0.3 }).f.x < run({ x: 1 }).f.x / 2); assert(run({ boost: true }).speed > FLIGHTS.normal.speed * 1.2);
});
test('it can loop all the way round, and levels its wings afterward', () => { const e = empty(); let back = false, home = false; e.stick.y = 1; for (let i = 0; i < 76; i++) { e.tick(0.1); if (e.f.z > 0.9) back = true; if (back && e.f.z < -0.9) home = true; } assert(back && home); e.stick.x = 1; e.tick(0.25); e.stick.x = e.stick.y = 0; for (let i = 0; i < 100; i++) e.tick(0.1); assert(Math.abs(e.r.y) < 0.05 && e.u.y > 0); for (const [a, b] of [[e.f, e.r], [e.f, e.u], [e.r, e.u]]) assert(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z) < 1e-6); });
test('it knows when it is upside down, and turns itself right side up when the stick is let go', () => {
  const e = empty(); assert(!e.flipped); e.stick.y = 1; while (e.u.y > -0.9) e.tick(1 / 60); assert(e.flipped); e.stick.y = 0; let t = 0; while (e.flipped && t < 9) { e.tick(1 / 60); t += 1 / 60; } assert(t < 4, 'level after ' + t); for (let i = 0; i < 40; i++) e.tick(0.1); assert(!e.flipped && e.u.y > 0.8);
});
test('a flight to a place: it has to be steered to, and ends there', () => {
  const set = { n: 0, speed: 60, aim: 1e9, drift: 0, far: 2000 }, go = hands => { const log = [], e = new Flight(set, t => log.push(t), seeded(4)); e.ringIn = 1e9; while (!e.over && e.t < 90) { hands?.(e); e.step(1 / 60); } return { e, log }; };
  const a = go(e => autopilot(e, false)); assert(a.e.arrived && !a.e.lives !== true); assert.equal(a.log.at(-1), 'arrived'); assert(a.e.t > 20 && a.e.t < 45, String(a.e.t)); assert(a.e.done() > 0.99); const b = go(); assert(!b.e.arrived, 'without steering it is missed'); assert(NEAR > 0 && !new Flight('easy').goal);
});
test('a flight with rings needs its number of rings; a missed one does not count, and one more is laid ahead', () => {
  const set = { n: 0, speed: 60, aim: 1e9, drift: 0, far: 2400, rings: 6 }; for (let s = 1; s < 9; s++) { const log = [], e = new Flight(set, t => log.push(t), seeded(s)); assert.equal(e.gates.length, 6); while (!e.over && e.t < 120) { autopilot(e, false); e.step(1 / 60); } assert(e.arrived, 'seed ' + s); assert.equal(e.rings, 6); assert.equal(log.at(-1), 'arrived'); }
  const log = [], e = new Flight(set, t => log.push(t), seeded(3)), far = Math.hypot(e.goal.x, e.goal.y, e.goal.z), last = e.gates.at(-1), first = e.ring; Object.assign(first, { x: 60, y: 0, z: -1, nx: 0, ny: 0, nz: -1, sx: 0, sy: 0, sz: 0 }); for (let i = 0; i < 30; i++) e.step(1 / 60);
  assert.equal(log.filter(t => t === 'missed').length, 1); assert(e.ring !== first && e.ring === e.gates[0] && e.gates.length === 6 && e.past[0] === first); assert.equal(e.hud()[0], '0/6'); const more = e.gates.at(-1); assert(more !== last && -more.z > -last.z + 50 && -e.goal.z > -more.z, 'a new ring after the last one, before the goal'); assert(Math.hypot(e.goal.x, e.goal.y, e.goal.z) > far + 100);
  while (!e.over && e.t < 160) { autopilot(e, false); e.step(1 / 60); } assert(e.arrived && e.rings === 6, 'the others are enough, without turning back');
  const b = new Flight(set, t => log.push(t), seeded(4)), q = b.ring; Object.assign(q, { x: 60, y: 0, z: 1, nx: 0, ny: 0, nz: -1, sx: 0, sy: 0, sz: 0 }); b.step(1 / 60); Object.assign(q, { x: 0, y: 0, z: -0.5 }); b.step(1 / 60); assert(log.includes('found') && !b.past.length && b.rings === 1 && b.gates.length === 5, 'going back for it counts too');
  const no = new Flight(set, () => {}, seeded(5)); while (no.t < 120) { const g = no.goal; no.stick.x = Math.max(-1, Math.min(1, (g.x / Math.abs(g.z) - no.f.x) * 3)); for (const r of no.gates) r.x = r.x || 1; if (no.ring) no.ring.x += Math.abs(no.ring.x) < 40 ? 60 : 0; no.step(1 / 60); } assert(!no.arrived && no.rings < 6, 'no rings, no arrival');
});
test('the joystick is quiet at the middle, gentle near it and full at the edge', () => {
  assert.deepEqual(push(0, 0), { x: 0, y: 0 }); assert.deepEqual(push(0.05, 0.05), { x: 0, y: 0 }); assert(push(0.5, 0).x > 0.3 && push(0.5, 0).x < 0.5); assert.equal(push(1, 0).x, 1); assert.equal(push(0, -1).y, -1); const d = push(0.6, 0.8); assert(Math.abs(d.x - 0.6) < 1e-9 && Math.abs(d.y - 0.8) < 1e-9);
});
test('a rock is hit where it is drawn', () => { const e = new Flight('hard', () => {}, seeded(3)), v = new THREE.Vector3(); for (const q of e.rocks.slice(0, 60)) { const p = stone(q.big ? 3 : 2, q.look).attributes.position, Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axisOf(q)), angleOf(q, 7)); for (let i = 0; i < p.count; i += 97) { v.fromBufferAttribute(p, i).multiplyScalar(q.r); const far = v.length(); v.applyQuaternion(Q).normalize().multiplyScalar(-90); assert(Math.abs(reach({ ...q, x: v.x, y: v.y, z: v.z }, 7) - far) < 1e-3 * q.r); } } });
test('a rock costs one life, then a short safe time; the third ends the flight', () => {
  const log = [], e = new Flight('normal', t => log.push(t), seeded(2)), put = () => { Object.assign(e.rocks[0], { x: 0, y: 0, z: -3, vx: 0, vy: 0, vz: 0, r: 5 }); e.step(1 / 60); };
  e.ringIn = 1e9; put(); assert.equal(e.lives, HULL); e.safe = 0; put(); assert.equal(e.lives, 2); put(); assert.equal(e.lives, 2); e.safe = 0; put(); e.safe = 0; put(); assert(e.over); assert.deepEqual(log.filter(t => t === 'hit').length, 3); assert.equal(log.at(-1), 'dead');
});
test('a ring gives a life back, never more than the hull holds; missing one is free', () => {
  const log = [], e = empty(); e.event = (t, x) => log.push([t, x]); const gate = x => { e.ring = { x, y: 0, z: -0.5, nx: 0, ny: 0, nz: -1, t: 0 }; e.step(1 / 60); };
  e.lives = 2; gate(3); assert.equal(e.lives, 3); gate(3); assert.equal(e.lives, 3); gate(40); assert.equal(e.lives, 3); assert(e.ring); e.ring = { x: 0, y: 0, z: -0.5, nx: 0, ny: 0, nz: 1, t: 0 }; e.step(1 / 60); assert.equal(e.ring, null, 'from behind'); assert.deepEqual(log, [['ring', true], ['ring', false], ['ring', false]]);
});
test('rocks stay around the ship, and none shows up in its face', () => { const e = new Flight('hard', () => {}, seeded(5)); let old = new Map(); for (let i = 0; i < 3000 && !e.over; i++) { autopilot(e); e.lives = 3; e.step(1 / 60); for (const q of e.rocks) { const d = Math.hypot(q.x, q.y, q.z), o = old.get(q); assert(d <= FAR * 1.01); if (o !== undefined && Math.abs(d - o) > 20) assert(d > FAR * 0.9, 'came in at ' + d); old.set(q, d); } } });
test('only real flying keeps the ship whole: no trick does', () => {
  const out = {}; for (const l of Object.keys(FLIGHTS)) { const of = f => middle(Array.from({ length: 5 }, (_, i) => fly(l, i + 1, f).e.t)), hold = (x, y) => of(e => { e.stick.x = x; e.stick.y = y; }), lazy = Math.max(hold(0, 0), hold(1, 0), hold(0, 1), hold(0.4, 0.2)), good = of(autopilot); out[l] = [Math.round(lazy), Math.round(good)]; assert(lazy < 25 && good > lazy * 2, l + out[l]); }
  console.log('seconds until the end, [best trick, simple pilot]:', JSON.stringify(out));
});
test('sweeping over rocks in a turn does not flash marks for single moments', () => { const e = new Flight('hard', () => {}, seeded(9)), on = new Map(); e.stick.x = 1; let short = 0, all = 0; for (let i = 0; i < 1200; i++) { e.lives = 3; e.step(1 / 60); const now = new Set(e.warned); for (const q of now) on.set(q, (on.get(q) || 0) + 1); for (const [q, n] of [...on]) if (!now.has(q)) { all++; if (n < 4) short++; on.delete(q); } } assert(all > 5 && short / all < 0.1, short + ' of ' + all); });
