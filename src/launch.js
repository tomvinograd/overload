// Launch day: straight up through a snowstorm, on a narrow way, with empty engines to drop at the right moment. Rules only.
// It has the same outside as a Flight. x, y: how far the rocket is from the middle of the way, seen by a pilot who looks up along it. s: how high it is.
import { HULL } from './flight.js';
export const STAGES = ['side engines', 'big tank', 'nose cover'], COUNT = 3.6;
const PUSH = 46, DRAG = 1.5, LATE = 1.8, ALONE = 1.7;
const soft = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export class Launch {
  // set: speed (at the start and at the end), far, wide (half of the way), bend (how far the way wanders), wind (how hard it blows), drops (where the engines run empty, as parts of the way)
  // event: count (3, 2, 1, 0), wind ({ x, y }), empty (an engine, or the cover: drop it now), drop (which), early, back (on the way again), hit ({ why }), dead, arrived
  constructor(set, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set, event, rnd, scene: 'launch', t: 0, roll: 0, turn: 0, nose: 0, lives: HULL, score: 0, rings: 0, close: 0, safe: 0, over: false, arrived: false, flipped: false, rocks: [], warned: [], gates: [], ring: null, goal: null, all: 0, speed: 0, x: 0, y: 0, vx: 0, vy: 0, s: 0, said: 4, stage: 0, tank: 1, call: 0, out: 0, was: false, gust: { x: 0, y: 0, k: 0 }, gustIn: 5.5, blow: 0 });
    this.r = { x: 1, y: 0, z: 0 }; this.u = { x: 0, y: 1, z: 0 }; this.f = { x: 0, y: 0, z: -1 }; this.stick = { x: 0, y: 0, boost: false }; this.p = [0, 1, 2, 3].map(() => rnd() * 6.283);
  }
  // The middle of the way at a height.
  mid(s) { const k = this.set.bend * soft(150, 700, s), p = this.p; return [k * (Math.sin(s / 210 + p[0]) * 0.7 + Math.sin(s / 87 + p[1]) * 0.3), k * (Math.sin(s / 240 + p[2]) * 0.65 + Math.sin(s / 101 + p[3]) * 0.35)]; }
  // How thick the storm is, from 1 on the ground to 0 over the clouds.
  storm() { return 1 - soft(0.24, 0.42, this.done()); }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  lose(why) { this.lives--; this.safe = 2; this.event('hit', { x: 0, y: 0, z: -6, r: 3, why }); if (!this.lives) { this.over = true; this.event('dead'); } }
  drop() { this.event('drop', this.stage); this.stage++; this.call = 0; this.tank = 1; }
  step(dt) {
    const k = this.stick, s = this.set, press = k.boost && !this.was; this.was = k.boost; this.t += dt; this.safe = Math.max(0, this.safe - dt);
    const left = Math.ceil(COUNT - this.t); if (left < this.said && this.said > 0) { this.said = Math.max(0, left); if (this.said < 4) this.event('count', this.said); } if (this.t < COUNT) return;
    const to = 1 - Math.exp(-dt * 5), d = this.done(); this.speed += (s.speed[0] + (s.speed[1] - s.speed[0]) * d - this.speed) * (1 - Math.exp(-dt * 0.9));
    // The wind comes in gusts, each one from its own side; it is told a moment before. Over the clouds there is less of it.
    const g = this.gust; if ((this.gustIn -= dt) <= 0) { const a = this.rnd() * 6.283; g.x = Math.cos(a); g.y = Math.sin(a) * 0.7; g.k = 0; this.blow = 2.6; this.gustIn = 3.6 + this.rnd() * 1.4; this.event('wind', g); }
    this.blow = Math.max(0, this.blow - dt); g.k = s.wind * soft(2.6, 1.9, this.blow) * soft(0, 0.6, this.blow) * (0.55 + 0.45 * this.storm());
    const [x0, y0] = this.mid(this.s); this.s += this.speed * dt; const [x1, y1] = this.mid(this.s);
    this.vx += (k.x * PUSH + g.x * g.k - this.vx * DRAG) * dt; this.vy += (k.y * PUSH + g.y * g.k - this.vy * DRAG) * dt; this.x += this.vx * dt - (x1 - x0); this.y += this.vy * dt - (y1 - y0);
    this.turn += (k.x * 0.5 - this.turn) * to; this.nose += (k.y * 0.4 - this.nose) * to; this.roll += (-k.x * 0.14 - g.x * g.k * 0.004 - this.roll) * to * 0.6;
    if (this.s >= s.far) { this.over = this.arrived = true; this.event('arrived'); return; }
    // Off the way: a short while is fine, longer costs a life. The rocket is brought back.
    const off = Math.hypot(this.x, this.y); this.out = off > s.wide && !this.safe ? this.out + dt : Math.max(0, this.out - dt * 2);
    if (off > s.wide * 3) { this.x *= s.wide * 3 / off; this.y *= s.wide * 3 / off; } if (this.safe) { this.x -= this.x * dt * 1.6; this.y -= this.y * dt * 1.6; }
    if (this.out > ALONE) { this.out = 0; this.lose('Off the way'); if (this.over) return; }
    // The engines: each burns until its place on the way. Then it has to go, soon, but not before.
    const at = s.drops[this.stage], from = s.drops[this.stage - 1] || 0; if (at === undefined) return; this.tank = Math.max(0, 1 - (d - from) / (at - from));
    if (this.tank) { if (press && this.tank < 0.9) { const a = this.rnd() * 6.283; this.vx += Math.cos(a) * 30; this.vy += Math.sin(a) * 30; this.event('early'); } return; }
    if (!this.call) { this.event('empty', this.stage); this.was = true; } this.call += dt; if (press) this.drop(); else if (this.call > LATE) { this.lose('Dropped too late'); this.drop(); }
  }
  get late() { return this.call ? Math.max(0, 1 - this.call / LATE) : 1; }
  left() { return Math.max(0, this.set.far - this.s); }
  done() { return Math.min(1, this.s / this.set.far); }
  hud() { return [String(Math.round(this.done() * 100)), 'km up']; }
}
