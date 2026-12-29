// Through the door: a tunnel of light that bends, with walls that close in and barriers to fly past. Rules only.
// It has the same outside as a Flight. The ship is at x, y from the middle of the tunnel, s along it, and always looks along it.
import { HULL } from './flight.js';
export const STEP = 8, SIZE = 22, KINDS = ['hole', 'half', 'bar'];
const PUSH = 78, DRAG = 1.9, SHIP = 1.7, HALF = 3, BAR = 4.6;
const soft = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Tunnel {
  // set: speed, far, bend (how sharp the turns are), gap (the way between barriers), hole (the size of an opening), tight (how far the walls close in)
  // event: arrived, close, hit ({ why }), dead
  constructor(set, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set, event, rnd, scene: 'tunnel', t: 0, roll: 0, turn: 0, nose: 0, lives: HULL, score: 0, rings: 0, close: 0, safe: 2, over: false, arrived: false, flipped: false, rocks: [], warned: [], gates: [], ring: null, goal: null, all: 0, speed: set.speed, x: 0, y: 0, vx: 0, vy: 0, s: 0 });
    this.r = { x: 1, y: 0, z: 0 }; this.u = { x: 0, y: 1, z: 0 }; this.f = { x: 0, y: 0, z: -1 }; this.stick = { x: 0, y: 0, boost: false }; this.back = { x: 60, y: 90, z: -1500 };
    this.p = [0, 1, 2, 3].map(() => rnd() * 6.283); this.walls = []; let last = '';
    for (let s = 330, n = 0; s < set.far - 260; s += set.gap * (0.85 + rnd() * 0.3) * (1.15 - 0.3 * s / set.far), n++) {      // the first one is a hole, then never the same kind twice
      const kind = n ? KINDS.filter(k => k !== last)[Math.floor(rnd() * 2)] : 'hole', a = rnd() * 6.283, d = this.size(s) - set.hole - 1; last = kind;
      this.walls.push({ s, kind, a, w: kind === 'hole' ? 0 : (rnd() < 0.5 ? -1 : 1) * (0.25 + rnd() * 0.35), x: Math.cos(a) * d * (n ? 1 : 0.5), y: Math.sin(a) * d * (n ? 1 : 0.5), r: set.hole + (n ? 0 : 2), t0: s / set.speed, warn: 0 });
    }
  }
  // How sharp it turns at a place, to the right and up.
  curve(s) { const k = this.set.bend * soft(60, 420, s) * (1 - soft(this.set.far - 330, this.set.far - 120, s)), p = this.p; return [k * (Math.sin(s / 97 + p[0]) * 0.7 + Math.sin(s / 41 + p[1]) * 0.3), k * (Math.sin(s / 113 + p[2]) * 0.65 + Math.sin(s / 47 + p[3]) * 0.35)]; }
  size(s) { const f = this.set.far; return SIZE - this.set.tight * soft(0, f * 0.8, s) + 1.4 * Math.sin(s / 37) + 26 * soft(f - 260, f, s); }
  angle(q) { return q.a + q.w * (this.t - q.t0); }
  // How far from the open way a place at a barrier is; 0 or less: free.
  inside(q, x, y, a = this.angle(q)) { if (q.kind === 'hole') return Math.hypot(x - q.x, y - q.y) + SHIP - q.r; const k = x * Math.cos(a) + y * Math.sin(a); return q.kind === 'half' ? k + SHIP + HALF : BAR + SHIP - Math.abs(k); }
  // A good place to fly through it, near where the ship is.
  way(q, when = 0) {
    if (q.kind === 'hole') return q; const a = this.angle(q) + q.w * when, c = Math.cos(a), s = Math.sin(a), k = this.x * c + this.y * s, side = -this.x * s + this.y * c, d = q.kind === 'half' ? -(HALF + this.size(q.s)) / 2 : (k < 0 ? -1 : 1) * (BAR + this.size(q.s)) / 2, e = Math.max(-6, Math.min(6, side)); return { x: c * d - s * e, y: s * d + c * e };
  }
  get ahead() { return this.walls.find(q => q.s > this.s); }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  lose(why) { if (this.safe) return; this.lives--; this.safe = 1.6; this.event('hit', { x: 0, y: 0, z: -6, r: 3, why }); if (!this.lives) { this.over = true; this.event('dead'); } }
  step(dt) {
    const k = this.stick, s = this.set, to = 1 - Math.exp(-dt * 6); this.t += dt; this.safe = Math.max(0, this.safe - dt);
    this.speed += (s.speed * (k.boost ? 1.45 : 1) - this.speed) * (1 - Math.exp(-dt * 2)); const [bx, by] = this.curve(this.s), out = this.speed ** 2;      // a turn pushes the ship outward
    this.vx += (k.x * PUSH - bx * out - this.vx * DRAG) * dt; this.vy += (k.y * PUSH - by * out - this.vy * DRAG) * dt; this.x += this.vx * dt; this.y += this.vy * dt; const was = this.s; this.s += this.speed * dt;
    this.turn += (k.x * 0.6 - this.turn) * to; this.nose += (k.y * 0.5 - this.nose) * to; this.roll += ((-k.x * 0.22 + bx * 60) - this.roll) * to * 0.6;
    if (this.s >= s.far) { this.over = this.arrived = true; this.warned.length = 0; this.event('arrived'); return; }
    const d = Math.hypot(this.x, this.y), room = this.size(this.s) - SHIP; if (d > room) { const nx = this.x / d, ny = this.y / d, v = this.vx * nx + this.vy * ny; this.x = nx * room; this.y = ny * room; this.vx -= nx * (Math.max(0, v) + 20); this.vy -= ny * (Math.max(0, v) + 20); this.lose('Into the wall'); if (this.over) return; }
    this.warned.length = 0;
    for (const q of this.walls) {
      if (q.s < was) continue; if (q.s <= this.s) { const i = this.inside(q, this.x, this.y); if (i > 0) { this.lose('Into a barrier'); if (this.over) return; } else if (i > -1.2 && !this.safe) { this.close++; this.event('close'); } continue; }
      const t = (q.s - this.s) / this.speed; q.warn = 0; if (t > 1.1) break; if (this.inside(q, this.x + this.vx * t * 0.6, this.y + this.vy * t * 0.6, this.angle(q) + q.w * t) > 0) { q.warn = Math.max(0.01, t); this.warned.push(q); }
    }
  }
  left() { return Math.max(0, this.set.far - this.s); }
  done() { return Math.min(1, this.s / this.set.far); }
  hud() { return [Math.round(this.left()).toLocaleString('en-US'), 'to go']; }
}
