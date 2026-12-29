// Away from the wave: low over the sea, between rocks, with a wave behind that is faster than the ship without Boost. Rules only.
import { Flight, FAR, SHIP, HULL, reach, dot, toward } from './flight.js';
const TOP = 44, START = 230;
export class Wave extends Flight {
  // set: n rocks, speed, wave (how much faster than the ship the wave is), far (the way to run)
  // event: arrived, close, hit ({ why }), dead, smash
  constructor(set, event = () => {}, rnd = Math.random) {
    super({ ...set, n: 0, aim: 1e9, drift: 0, far: 0 }, event, rnd); this.set = set; this.alt = 22; this.gap = START; this.run = 0; this.sea = true; this.safe = 2;
    for (let i = 0; i < set.n; i++) { const k = {}; do this.rise(k, 90 + rnd() * (FAR - 95)); while (-k.z < 260 && Math.abs(k.x) < 45 + k.r); this.rocks.push(k); }      // the way is clear at the start
     this.goal = { x: 0, y: 90, z: -set.far - 1500, far: set.far + 1500 };
  }
  // A rock that stands in the water, or now and then one thrown up by the storm. ahead: how far.
  rise(k, ahead = FAR * 0.985) {
    const h = Math.atan2(this.f.x, -this.f.z) + (this.rnd() - 0.5) * 2.5, high = this.rnd() < 0.25; this.stone(k, high ? 4 + this.rnd() * 5 : 9 + this.rnd() * 17); k.big = k.r > 20; k.look = k.big ? 3 : k.look; k.vx = k.vy = k.vz = 0; if (!high) k.spin = 0;
    k.base = high ? 14 + this.rnd() * 28 : k.r * (this.rnd() * 0.7 - 0.1); k.x = Math.sin(h) * ahead; k.z = -Math.cos(h) * ahead; k.y = k.base - this.alt; const l = Math.hypot(k.x, k.y, k.z); if (l > FAR - 2) { k.x *= (FAR - 2) / l; k.z *= (FAR - 2) / l; } return k;
  }
  lose(at, why) { if (this.safe) return; this.lives--; this.safe = 1.5; this.event('hit', { ...at, why }); if (!this.lives) { this.over = true; this.event('dead'); } }
  step(dt) {
    const k = this.stick, s = this.set, { f, r, u } = this; this.t += dt; this.safe = Math.max(0, this.safe - dt);
    const up = this.alt > TOP ? -1 : k.y, stop = (f.y > 0.5 && up > 0) || (f.y < -0.5 && up < 0);
    this.turn = toward(this.turn, k.x * 0.95, dt * 7); this.nose = toward(this.nose, stop ? 0 : up * 0.75, dt * 7); this.roll = -this.turn / 0.95 * 0.45;
    if (this.alt < 13 && f.y < 0) this.nose += (13 - this.alt) * 0.09 * (k.y < -0.6 ? 0.4 : 1);      // the air over the water carries a little
    this.steer(f, r, u, dt); this.trim();
    this.speed = toward(this.speed, s.speed * (k.boost ? 1.6 : 1), dt * 2); const v = this.speed, mx = f.x * v * dt, my = f.y * v * dt, mz = f.z * v * dt; this.alt += my;
    if (this.alt < 3) { this.alt = 3; if (f.y < 0) { f.y = 0.22; this.trim(); this.nose = 0.2; } this.lose({ x: f.x * 5, y: -2, z: f.z * 5, r: 3 }, 'You hit the water'); if (this.over) return; }
    const on = -mz; this.run += on; this.gap = Math.min(300, this.gap + on - s.speed * s.wave * dt); if (this.gap <= 0) { this.gap = 130; this.safe = 0; this.lose({ x: 0, y: 0, z: 8, r: 5 }, 'The wave got you'); if (this.over) return; }
    const g = this.goal; g.x -= mx; g.y -= my; g.z -= mz; if (this.run >= s.far) { this.over = this.arrived = true; this.warned.length = 0; this.event('arrived'); return; }
    this.warned.length = 0;
    for (const q of this.rocks) {
      q.x -= mx; q.z -= mz; q.y = q.base - this.alt; const d = Math.hypot(q.x, q.y, q.z), way = dot(q, f); q.warn = 0; if (d > FAR || way < -90) { this.rise(q); continue; }
      if (d < q.r * 1.2 + 12 && d - reach(q, this.t) - SHIP < 0) { const at = { x: q.x, y: q.y, z: q.z, r: q.r }; if (this.safe) this.event('smash', at); this.rise(q); this.lose(at); if (this.over) return; continue; }
      if (q.front && way < 0 && d - q.r < 7 && !this.safe) { this.close++; this.event('close'); } q.front = way > 0;
      const when = way / v, meet = when > 0 && when < 1.7 && Math.hypot(q.x - f.x * way, q.y - f.y * way, q.z - f.z * way) < q.r + SHIP + 0.5; q.sure = Math.max(0, Math.min(0.3, q.sure + (meet ? dt : -dt * 1.5))); if (q.sure > 0.12 && when > 0) { q.warn = Math.max(0.01, when); this.warned.push(q); }
    }
  }
  left() { return Math.max(0, this.set.far - this.run); }
  done() { return this.run / this.set.far; }
  hud() { return [Math.round(this.left()).toLocaleString('en-US'), 'to go']; }
}
