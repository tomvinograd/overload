// The shepherd: low over a star that is covered with moss. A lamp calls the swarms, and they follow the ship. Rules only.
// It has the same outside as a Flight. x: to the side, y: how high over the star, s: how far along.
import { HULL } from './flight.js';
export const SIDE = 36, TOP = 44, SEE = 115, BURN = 5;
const PUSH = 74, DRAG = 1.8, SHIP = 1.7, DRAIN = 1.5;
const soft = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Herd {
  // set: speed, need (swarms), spare (how many may stay behind), way (between two swarms), reach (how near the lamp has to be), fire (fountains between two swarms), hold (seconds of light that a swarm needs), fill (seconds until an empty lamp is full), shy (how far the swarms dance around their place)
  // event: join (a swarm follows), missed, astray (too many stayed behind), close, hit ({ why }), dead, arrived
  constructor(set, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set, event, rnd, scene: 'herd', t: 0, roll: 0, turn: 0, nose: 0, lives: HULL, score: 0, rings: 0, close: 0, safe: 2, over: false, arrived: false, flipped: false, rocks: [], warned: [], gates: [], ring: null, goal: null, all: set.need, speed: set.speed, x: 0, y: 20, vx: 0, vy: 0, s: 0, tank: 1, lamp: false, dry: false, end: 0 });
    this.r = { x: 1, y: 0, z: 0 }; this.u = { x: 0, y: 1, z: 0 }; this.f = { x: 0, y: 0, z: -1 }; this.stick = { x: 0, y: 0, boost: false };
    let side = rnd() < 0.5 ? 1 : -1; this.swarms = Array.from({ length: set.need + set.spare }, (_, i) => { side = rnd() < 0.8 ? -side : side; const x = side * (i ? 8 + rnd() * 20 : 6), y = i ? 12 + rnd() * 22 : 20; return { X: x, Y: y, a: rnd() * 6.283, w: (rnd() < 0.5 ? -1 : 1) * (1.5 + rnd() * 0.7), i, s: 300 + i * set.way * (0.92 + rnd() * 0.16), x, y, k: 0, got: 0, gone: false }; });
    // The fire: a column to fly around, near the straight way between two swarms, or a low curtain to fly over.
    this.fires = []; for (let i = 0; i < this.swarms.length - 1; i++) { const a = this.swarms[i], b = this.swarms[i + 1]; for (let n = 0; n < set.fire; n++) { const k = (n + 1) / (set.fire + 1), wall = (i + n) % 3 === 2; this.fires.push({ s: a.s + (b.s - a.s) * k, x: wall ? 0 : a.X + (b.X - a.X) * k + (rnd() - 0.5) * 12, wall, w: wall ? SIDE * 2 : 5.5 + rnd() * 2, h: wall ? 15 + rnd() * 5 : 70, warn: 0, id: this.fires.length }); } }
  }
  get next() { return this.swarms.find(q => !q.got && !q.gone); }
  get spare() { return this.swarms.filter(q => !q.gone).length - this.all; }
  // How high the fire stands: it only rises when the ship comes near.
  high(q) { return q.h * soft(250, 120, q.s - this.s); }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  lose(why) { if (this.safe || this.end) return; this.lives--; this.safe = 2; this.event('hit', { x: 0, y: 0, z: -6, r: 3, why }); if (!this.lives) { this.over = true; this.event('dead'); } }
  step(dt) {
    const k = this.stick, to = 1 - Math.exp(-dt * 6); this.t += dt; this.safe = Math.max(0, this.safe - dt); const was = this.s; this.s += this.speed * dt;
    this.vx += (k.x * PUSH - this.vx * DRAG) * dt; this.vy += (k.y * PUSH * 0.85 - this.vy * DRAG) * dt; this.x += this.vx * dt; this.y += this.vy * dt; if (Math.abs(this.x) > SIDE) { this.x = Math.sign(this.x) * SIDE; this.vx = 0; } if (this.y > TOP) { this.y = TOP; this.vy = 0; }
    this.turn += (k.x * 0.6 - this.turn) * to; this.nose += (k.y * 0.5 - this.nose) * to; this.roll += (-k.x * 0.24 - this.roll) * to * 0.6;
    if (this.end) { if ((this.end -= dt) <= 0) { this.over = this.arrived = true; this.warned.length = 0; this.event('arrived'); } return; }
    if (this.y < BURN) { this.y = BURN; this.vy = 26; this.lose('Too close to the star'); if (this.over) return; }
    // The lamp: it runs down while it shines, and fills up when it is off. An empty one needs a moment.
    this.lamp = k.boost && !this.dry; this.tank = Math.max(0, Math.min(1, this.tank + (this.lamp ? -dt / DRAIN : dt / this.set.fill))); if (!this.tank) this.dry = true; else if (this.tank > 0.6) this.dry = false;
    for (const q of this.swarms) {
      if (q.got || q.gone) continue; const d = q.s - this.s; const shy = this.set.shy * (q.i ? 1 : 0.4); q.x = Math.max(4 - SIDE, Math.min(SIDE - 4, q.X + Math.cos(q.a + this.t * q.w) * shy)); q.y = Math.max(10, q.Y + Math.sin(q.a + this.t * q.w * 1.3) * shy * 0.6); if (d > SEE) { if (d > 700) break; continue; } const near = Math.hypot(q.x - this.x, q.y - this.y) < this.set.reach;
      if (near && this.lamp) { if ((q.k += dt / this.set.hold) >= 1) { q.got = this.t; this.rings++; this.event('join'); if (this.rings >= this.all) { this.end = 1.6; return; } } } else q.k = Math.max(0, q.k - dt * 0.5);
      if (d < -4 && !q.got) { q.gone = true; this.event('missed'); if (this.spare < 0) { this.over = true; this.event('astray'); return; } }
    }
    this.warned.length = 0;
    for (const q of this.fires) { if (q.s < was) continue; const t = (q.s - this.s) / this.speed, x = this.x + this.vx * Math.max(0, t) * 0.6, y = this.y + this.vy * Math.max(0, t) * 0.6, off = q.wall ? y - SHIP - q.h : Math.abs(x - q.x) - SHIP - q.w; q.warn = 0; if (t > 2) break; if (t <= 0) { if (off < 0) { this.lose('Into the fire'); if (this.over) return; } else if (off < 2 && !this.safe) { this.close++; this.event('close'); } } else if (off < 0) { q.warn = Math.max(0.01, t); this.warned.push(q); } }
  }
  left() { return this.all - this.rings; }
  done() { return Math.min(1, this.rings / this.all); }
  hud() { return [`${this.rings}/${this.all}`, 'swarms']; }
}
