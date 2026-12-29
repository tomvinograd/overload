// Docking with the other ship: rules only. Both ships float; the other one turns slowly, and its door goes round with it.
// It has the same outside as a Flight (stick, lives, rocks, ...), so the cabin and the screen treat them alike.
import { HULL } from './flight.js';
const PUSH = 17, DRAG = 0.75, FAST = 17, CREEP = 1.5;
export class Dock {
  // set: far (how far it begins), door (how far the door is from the middle), spin, room (how far off the door still counts), soft (the fastest touch that is no bump), gust (how hard the star blows)
  // event: arrived, hit ({ why }), dead
  constructor(set, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set, event, rnd, t: 0, roll: 0, turn: 0, nose: 0, lives: HULL, score: 0, rings: 0, close: 0, safe: 0, over: false, arrived: false, flipped: false, rocks: [], warned: [], gates: [], ring: null, goal: null, all: 0, speed: 0, vx: 0, vy: 0, gx: 0, gy: 0, gustIn: 2 });
    this.r = { x: 1, y: 0, z: 0 }; this.u = { x: 0, y: 1, z: 0 }; this.f = { x: 0, y: 0, z: -1 }; this.stick = { x: 0, y: 0, boost: false }; this.angle = rnd() * 6.283; this.back = { x: 380, y: 230, z: -900 };
    this.x = (rnd() < 0.5 ? -1 : 1) * 26; this.y = 14; this.z = set.far;       // this ship, seen from the middle of the other
  }
  doorAt(a) { return { x: Math.cos(a) * this.set.door, y: Math.sin(a) * this.set.door }; }
  get mate() { return { x: -this.x, y: -this.y, z: -this.z, a: this.angle }; }
  get port() { const d = this.doorAt(this.angle); return { x: d.x - this.x, y: d.y - this.y, z: -this.z }; }
  // Where this ship will touch, if nothing changes.
  get touch() { const t = Math.min(4, this.z / Math.max(1, this.speed)); return { x: this.vx * t, y: this.vy * t, z: -this.z }; }
  off() { const p = this.port; return Math.hypot(p.x, p.y); }
  fast() { return this.speed > this.set.soft; }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  step(dt) {
    const k = this.stick, s = this.set; this.t += dt; this.safe = Math.max(0, this.safe - dt); this.angle += s.spin * dt;
    if ((this.gustIn -= dt) <= 0) { const a = this.rnd() * 6.283; this.gx = Math.cos(a) * s.gust; this.gy = Math.sin(a) * s.gust; this.gustIn = 1.5 + this.rnd() * 2; }
    this.vx += (k.x * PUSH + this.gx - this.vx * DRAG) * dt; this.vy += (k.y * PUSH + this.gy - this.vy * DRAG) * dt;
    this.speed += (k.boost ? (FAST - this.speed) * 0.9 : (CREEP - this.speed) * 0.55) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z -= this.speed * dt; this.roll += (-k.x * 0.12 - this.roll) * Math.min(1, dt * 4); this.turn = k.x * 0.5; this.nose = k.y * 0.4;
    for (const a of ['x', 'y']) if (Math.abs(this[a]) > 60) { this[a] = Math.sign(this[a]) * 60; this['v' + a] = 0; }
    if (this.z > 0) return;
    const off = this.off(); if (off < s.room && !this.fast()) { this.z = 0; this.over = this.arrived = true; this.event('arrived'); return; }
    this.lives--; this.event('hit', { x: 0, y: 0, z: -6, r: 3, why: off < s.room ? 'Too fast' : 'Missed the door' }); this.z = 34; this.speed = 0; this.vx *= -0.4; this.vy *= -0.4; this.safe = 1.2;
    if (!this.lives) { this.over = true; this.event('dead'); }
  }
  done() { return Math.min(1, 1 - this.z / this.set.far); }
  hud() { return [String(Math.max(0, Math.round(this.z))), this.fast() ? 'too fast' : 'to go']; }
}
