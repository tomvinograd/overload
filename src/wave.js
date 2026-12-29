// Away from the wave: low over the sea, over and around smaller waves, with a giant one behind that is faster than the ship without Boost. Rules only.
// Boost runs out. It fills up slowly, and much faster low over the water, where the small waves are in the way.
// The map floats on the water, far ahead. It has to be flown through, low. Then out from under the crest, and up, out of the air. Only that is an arrival.
import { Flight, HULL, toward } from './flight.js';
export const LIP = 215, SWELLS = 12;      // LIP: how far the crest of the giant hangs over in front of it
const TOP = 40, START = 300, AHEAD = 440, LOW = 23, CATCH = 24, EMPTY = 3.2, FILL = 2.2, SLOW = 45, OUT = 420, HALF = 0.12;
const soft = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// How high one small wave stands at a place. The same shape is drawn in sea.js.
export function rise(q, x, z) {
  const u = Math.abs(x - q.x) / q.w; if (u >= 1) return 0; const d = z - q.z + q.skew * (x - q.x), c = 1 - Math.abs(d) / (q.l * (d > 0 ? 0.7 : 1.3)); return c <= 0 ? 0 : q.h * q.up * soft(0, 1, c) * (1 - soft(HALF, 1, u));
}
export class Wave extends Flight {
  // set: rows (the way between small waves), speed, wave (how much faster than the ship the giant is; it gets a little faster), far (how far away the map is)
  // event: slow (touched low water), map (taken), missed (the map: it floats on, and is wider to catch), open (the sky is free: climb), full (Boost), arrived, close, hit ({ why }), dead, splash (how much water comes over the window, 0 to 1), empty
  constructor(set, event = () => {}, rnd = Math.random) {
    super({ ...set, n: 0, aim: 1e9, drift: 0, far: 0 }, event, rnd); Object.assign(this, { set, alt: 16, gap: START, run: 0, open: false, sea: true, safe: 2, tank: 1, dry: false, swells: [], rowIn: 0, last: '', under: false, low: false });
    this.map = this.goal = { x: (this.rnd() - 0.5) * 160, y: 0, z: -set.far, r: 16 }; this.got = false; this.space = { x: 0, y: 1500, z: -set.far - 1500 };
  }
  surf(x = 0, z = 0) { let h = 0; for (const q of this.swells) h = Math.max(h, rise(q, x, z)); return h; }
  swell(x, h, w, z = -AHEAD) { if (this.swells.length < SWELLS) this.swells.push({ x, z, h, w, l: 26 + h * 0.62, skew: (this.rnd() - 0.5) * 0.3, v: 10 + this.rnd() * 8, up: 0, warn: 0 }); }
  // One row, across the way the ship flies: a long low one to fly over, a high one to fly around, or two high ones with a way between them.
  row() {
    if (!this.got && Math.abs(this.map.z + AHEAD + 60) < 170) return;      // free water around the map
    const R = this.rnd, x = this.f.x / Math.max(0.5, -this.f.z) * AHEAD * 0.55 + (R() - 0.5) * 30, kind = this.last = ['long', 'high', 'pair'].filter(k => k !== this.last || k === 'long')[Math.floor(R() * (this.last === 'long' ? 3 : 2))] || 'long';
    if (kind === 'long') this.swell(x, 14 + R() * 13, 300); const w = 58 + R() * 30, h = 52 + R() * 12, s = R() < 0.5 ? -1 : 1, free = 20 + R() * 8;
    if (kind === 'high') { this.swell(x, h, w); this.swell(x + s * (w + 95), 10 + R() * 9, 150); }
    if (kind === 'pair') { const c = x + s * (18 + R() * 26); this.swell(c - free - w * 0.78, h, w); this.swell(c + free + w * 0.78, h, w); }
  }
  lose(why, k) { if (this.safe) return; this.lives--; this.safe = 1.6; this.event('splash', k); this.event('hit', { x: this.f.x * 6, y: -2, z: this.f.z * 6, r: 3, why }); if (!this.lives) { this.over = true; this.event('dead'); } }
  step(dt) {
    const k = this.stick, s = this.set, { f, r, u } = this, lip = this.gap < LIP; this.t += dt; this.safe = Math.max(0, this.safe - dt);
    const top = lip ? TOP - 5 : TOP, one = v => Math.max(-1, Math.min(1, v)), level = !this.open && Math.abs(k.y) < 0.08 ? one(-f.y * 2) : k.y;      // without a hand on the stick it flies level
    const up = !this.open && this.alt > top - 14 ? Math.min(level, one(((top - this.alt) * 0.045 - f.y) * 3)) : level, stop = (f.y > (this.open ? 0.86 : 0.5) && up > 0) || (f.y < -0.5 && up < 0);
    this.turn = toward(this.turn, k.x * 0.95, dt * 7); this.nose = toward(this.nose, stop ? 0 : up * 0.85, dt * 7); this.roll = -this.turn / 0.95 * 0.45;
    if (this.alt < 11 && f.y < 0) this.nose += (11 - this.alt) * 0.16 * (k.y < -0.6 ? 0.4 : 1);      // the air over the water carries a little
    this.steer(f, r, u, dt); this.trim();
    const floor = this.surf(); this.low = this.alt - floor < LOW; const boost = k.boost && !this.dry, had = this.tank; this.boosting = boost;
    this.tank = this.open ? 1 : Math.max(0, Math.min(1, this.tank + (boost ? -dt / EMPTY : dt / (this.low ? FILL : SLOW)))); if (!this.tank && !this.dry) { this.dry = true; this.event('empty'); } if (this.tank > 0.2) this.dry = false; if (this.tank === 1 && had < 1) this.event('full');
    this.speed = toward(this.speed, s.speed * (boost ? 1.6 : 1), dt * 2); const v = this.speed, mx = f.x * v * dt, my = f.y * v * dt, mz = f.z * v * dt; this.alt += my;
    const on = -mz, high = this.open && this.alt > TOP + 5; this.run += on; const pace = high ? 0.5 : s.wave + 0.06 * this.done(); this.gap = Math.min(340, this.gap + on - s.speed * pace * dt); if (high) this.gap = Math.max(this.gap, LIP + 8);
    for (const p of [this.space, this.map]) { p.x -= mx; p.y -= my; p.z -= mz; } const g = this.space, m = this.map; if (this.open) { g.x = toward(g.x, f.x * 900, dt * 1.5); g.y = toward(g.y, 1350, dt * 1.5); g.z = toward(g.z, -900, dt * 1.5); }      // the way out is steep
    if (!this.got) {
      m.y = this.surf(m.x, m.z) + 9 - this.alt; if (m.z < -800) m.x = Math.max(-260, Math.min(260, m.x));      // the current keeps it in front
      if (m.z >= 0) {
        if (Math.abs(m.x) < m.r && this.alt - this.surf() < CATCH) { this.got = true; this.goal = null; this.tank = 1; this.dry = false; this.event('map'); }
        else { m.x = one(f.x / Math.max(0.4, -f.z)) * 500 + (this.rnd() - 0.5) * 90; m.z = -750; m.r += 7; this.event('missed'); }
      }
    }
    const open = this.got && (high || !this.under); if (open !== this.open) { this.open = open; this.goal = open ? g : null; if (open) this.event('open'); }
    if (open && this.alt >= OUT) { this.over = this.arrived = true; this.warned.length = 0; this.event('arrived'); return; }
    if (!open && (this.rowIn -= on + 14 * dt) <= 0) { this.row(); this.rowIn = s.rows * (0.8 + this.rnd() * 0.4); }
    this.warned.length = 0;
    for (const q of this.swells) {
      const was = q.z; q.x -= mx; q.z += q.v * dt - mz; q.up = soft(-AHEAD, -AHEAD + 130, q.z); const t = -q.z / (q.v + Math.max(10, -f.z * v)); q.warn = 0;
      if (t > 0 && t < 1.5 && this.alt + f.y * v * t < rise(q, f.x * v * t, q.z) + 2) { q.warn = Math.max(0.01, t); this.warned.push(q); }
      if (was < 0 && q.z >= 0) { const over = this.alt - rise(q, 0, q.z), side = Math.abs(q.x) - q.w; if (!this.safe && q.h > 12 && ((over < 6 && over > 2 && rise(q, 0, q.z) > 8) || (q.h > 40 && side < 5 && side > -q.w * 0.4))) { this.close++; this.event('close'); } }
    }
    this.swells = this.swells.filter(q => q.z < Math.min(160, this.gap));
    // The water: a high wave or a steep dive costs a life. A low wave, or the sea itself, only slows the ship down.
    const h = this.surf(); if (this.alt < h + 2.4) {
      const high = this.swells.some(q => q.h > 34 && rise(q, 0, 0) > h - 0.1 && h > 5); this.alt = h + 2.4; if (f.y < 0.12) { f.y = 0.2; this.trim(); this.nose = 0.2; }
      if (!this.safe) { this.speed *= 0.6; if (high) this.lose('Into a high wave', 0.7); else { this.safe = 0.8; this.event('splash', 0.5); this.event('slow'); } } if (this.over) return;
    }
    // Out from under the crest, or back under it: through the water that falls from it.
    const now = this.gap < LIP - 6 ? true : this.gap > LIP + 6 ? false : this.under; if (now !== this.under) { this.under = now; this.event('splash', 0.8); }
    // Caught: a life, but the wave throws the ship out in front of it, with some Boost.
    if (this.gap <= 0) { this.gap = LIP + 25; this.safe = 0; this.under = this.dry = false; this.tank = 0.6; this.lose('The wave got you', 1); this.safe = 3; }
  }
  left() { return this.got ? 0 : Math.max(0, -this.map.z); }
  done() { return Math.max(0, Math.min(1, 1 - this.left() / this.set.far)); }
  hud() { return this.open ? [Math.max(0, Math.round(OUT - this.alt)).toString(), 'up to space'] : this.got ? ['Get out', 'of the wave'] : [Math.round(this.left()).toLocaleString('en-US'), 'to the map']; }
}
