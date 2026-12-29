// The asteroid flight: rules only, no drawing. The ship stays at the origin and the rocks move past it.
// The ship has three directions of its own: r to the right, u up, f ahead. It can turn and loop without end.
export const FLIGHTS = {
  easy: { n: 210, speed: 64, aim: 1.8, drift: 5 },
  normal: { n: 270, speed: 78, aim: 1.15, drift: 8 },
  hard: { n: 330, speed: 94, aim: 0.75, drift: 12 },
};
export const MOST = 440, FAR = 360, SHIP = 2, RING = 14, HULL = 3, BANK = 0.45, NEAR = 260;
export const GATE = 17;
const TURN = 0.95, NOSE = 0.85, SAFE = 1.5, SECTOR = 20, WARN = 2.1;
export const toward = (a, b, k) => a + (b - a) * (1 - Math.exp(-k));
export const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const spin = (a, b, t) => { const c = Math.cos(t), s = Math.sin(t); for (const i of ['x', 'y', 'z']) { const p = a[i], q = b[i]; a[i] = p * c + q * s; b[i] = q * c - p * s; } };   // a turns toward b
// How far the surface of a rock is from its middle, in a direction of the rock's own. The drawing uses the same numbers, so what looks like a hit is one.
export const surface = (look, x, y, z) => { const s = [1, 4, 8, 2.5][look]; return 0.92 + 0.13 * Math.sin(x * 3 + s) * Math.cos(y * 3.4 + s * 2) + 0.08 * Math.sin(z * 6 + s * 3) + 0.04 * Math.sin(x * 11 + y * 9 + s); };
export const axisOf = q => { const x = Math.sin(q.ax), y = Math.cos(q.ax), l = Math.hypot(1, 0.4); return [x / l, y / l, 0.4 / l]; }, angleOf = (q, t) => q.ax + t * q.spin;
export function reach(q, t) {   // the surface on the side that faces the ship
  const d = Math.hypot(q.x, q.y, q.z) || 1, x = -q.x / d, y = -q.y / d, z = -q.z / d, [a, b, c] = axisOf(q), w = -angleOf(q, t), C = Math.cos(w), S = Math.sin(w), k = (a * x + b * y + c * z) * (1 - C);
  return q.r * surface(q.look, x * C + (b * z - c * y) * S + a * k, y * C + (c * x - a * z) * S + b * k, z * C + (a * y - b * x) * S + c * k);
}

export class Flight {
  // level: a name, or numbers of its own. With far among them the flight has a goal that far away, and ends when the ship is NEAR it, after it flew through its number of rings.
  // event: arrived, missed (a ring is behind now; it does not count, and one more is waiting ahead), found (a missed ring was flown through after all), hit, smash (a rock broken by the shield), dead, ring (true when it gave a life back), close, sector
  constructor(level, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set: FLIGHTS[level] || level, event, rnd, t: 0, roll: 0, turn: 0, nose: 0, lives: HULL, score: 0, rings: 0, close: 0, sector: 1, safe: 2.5, over: false, aimIn: 2, ring: null, ringIn: 3, warned: [], turnNo: 0, flipped: false, arrived: false, goal: null, gates: [], past: [], wide: RING });
    this.r = { x: 1, y: 0, z: 0 }; this.u = { x: 0, y: 1, z: 0 }; this.f = { x: 0, y: 0, z: -1 };
    const { far } = this.set; if (far) this.goal = { x: far * 0.13, y: far * 0.08, z: -far * 0.988, far };   // a little to the side: it has to be steered to
    if (far && this.set.rings) this.lay(this.set.rings);
    this.stick = { x: 0, y: 0, boost: false };      // x: right, y: nose up, both from -1 to 1
    this.speed = this.set.speed; this.rocks = []; while (this.rocks.length < this.set.n) this.rocks.push(this.scatter({}));
  }
  // sway: how far a ring moves from side to side. guards: rocks that cross in front of each ring.
  // The rings of a flight to a goal: along the way there, each a little off the line. Only the first of them counts. A missed one stays where it is (past): going back for it is a choice, and one more is laid at the end of the way.
  lay(n) {
    const g = this.goal, d = Math.hypot(g.x, g.y, g.z), way = d - NEAR; this.wide = GATE; let side = this.rnd() < 0.5 ? 1 : -1;
    const at = Array.from({ length: n }, (_, i) => { const k = (i + 1) / (n + 1) * way / d, off = i ? 45 + this.rnd() * 45 : 20; side = -side; return { x: g.x * k + side * off, y: g.y * k + (this.rnd() - 0.5) * off * 1.2, z: g.z * k, t: 0 }; });
    at.forEach((p, i) => { const a = at[i - 1] || { x: 0, y: 0, z: 0 }, b = at[i + 1] || g, x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z); Object.assign(p, { nx: x / l, ny: y / l, nz: z / l }); });
    at.forEach(p => this.swing(p)); this.gates = at; this.ring = at[0]; this.all = n; this.leg = { x: g.x / d, y: g.y / d, z: g.z / d, l: way / (n + 1), side };
  }
  swing(p) { const a = this.rnd() * 6.283; p.sx = Math.cos(a); p.sy = Math.sin(a) * 0.6; p.sz = -(p.sx * p.nx + p.sy * p.ny) / p.nz; p.w = 0.7 + this.rnd() * 0.5; p.at = this.rnd() * 6.283; }
  // One more ring where the way ended, and the goal one leg farther. more = -1: the last ring is not needed any more.
  extend(more = 1) {
    const g = this.goal, w = this.leg, far = more * w.l * 0.6; if (more > 0) { const off = 45 + this.rnd() * 45, p = { x: g.x - w.x * NEAR - w.side * off, y: g.y - w.y * NEAR + (this.rnd() - 0.5) * off, z: g.z - w.z * NEAR, t: 0, nx: w.x, ny: w.y, nz: w.z }; w.side *= -1; this.swing(p); this.gates.push(p); } else this.gates.pop();
    g.x += w.x * far; g.y += w.y * far; g.z += w.z * far; this.ring = this.gates[0] || null;
  }
  // Rocks from far behind are put around a ring that comes into sight, and drift across the way into it.
  guard(q) {
    q.guarded = true; const back = this.rocks.filter(k => dot(k, this.f) < -40 && !k.guard).sort((a, b) => dot(a, this.f) - dot(b, this.f)).slice(0, this.set.guards || 0);
    for (const k of back) {
      const a = this.rnd() * 6.283, d = 22 + this.rnd() * 38, near = 10 + this.rnd() * 60, x = Math.cos(a), y = Math.sin(a), v = 5 + this.rnd() * 8; this.stone(k, 4 + this.rnd() * 6); k.front = true;
      k.x = q.x - q.nx * near + x * d; k.y = q.y - q.ny * near + y * d; k.z = q.z - q.nz * near; k.vx = -x * v; k.vy = -y * v; k.vz = 0;
    }
  }
  steer(f, r, u, dt) {
    spin(f, r, this.turn * dt); spin(f, u, this.nose * dt);
    // By itself the ship slowly turns its wings level, but not in a climb or a loop, or when it points straight up or down.
    const flat = Math.hypot(r.y, u.y); if (flat > 0.3) spin(r, u, -Math.atan2(r.y, u.y) * dt * 0.7 * Math.max(0, 1 - Math.abs(this.nose) * 4));
  }
  ahead(far, side = 0, up = 0) { const { f, r, u } = this, o = {}; for (const i of ['x', 'y', 'z']) o[i] = f[i] * far + r[i] * side + u[i] * up; return o; }
  stone(k, r) {
    const R = this.rnd, d = this.set.drift; k.r = r ?? (R() < 0.04 ? 22 + R() * 14 : 3 + 10 * R() ** 2); k.big = k.r > 20;
    k.vx = (R() - 0.5) * d * 2; k.vy = (R() - 0.5) * d * 2; k.vz = (R() - 0.5) * d * 2; k.look = k.big ? 3 : Math.floor(R() * 3); k.tone = R(); k.spin = (R() - 0.5) * (k.big ? 0.2 : 1.6); k.ax = R() * 6.28; k.front = true; k.sure = 0; k.warn = 0; k.hunt = false; return k;
  }
  // At the start: anywhere, but with a clear way ahead.
  scatter(k) { for (;;) { const q = [0, 1, 2].map(() => (this.rnd() * 2 - 1) * FAR), d = Math.hypot(...q); if (d > FAR || d < 70 || (Math.hypot(q[0], q[1]) < 45 && q[2] < 0)) continue; [k.x, k.y, k.z] = q; return this.stone(k); } }
  // Later: in from the far edge ahead, evenly over what the ship flies into.
  enter(k) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * FAR * 0.95; Object.assign(k, this.ahead(Math.sqrt(FAR * FAR - d * d) * 0.99, Math.cos(a) * d, Math.sin(a) * d)); return this.stone(k); }
  // One rock that will be where the ship is about to be, also when it circles. It takes the place of the one farthest behind.
  aim() {
    let k = null, least = -30; for (const q of this.rocks) { const d = dot(q, this.f); if (d < least) { least = d; k = q; } } if (!k) return;
    const f = { ...this.f }, r = { ...this.r }, u = { ...this.u }, p = { x: 0, y: 0, z: 0 }, T = 4, h = 0.1; for (let t = 0; t < T; t += h) { this.steer(f, r, u, h); for (const i in p) p[i] += f[i] * this.speed * h; }
    const l = Math.hypot(p.x, p.y, p.z) || 1, off = () => (this.rnd() - 0.5) * 8, far = FAR * 0.97, d = l > 60 ? p : this.f, m = l > 60 ? l : 1;
    k.x = d.x / m * far; k.y = d.y / m * far; k.z = d.z / m * far; this.stone(k, 5 + this.rnd() * 8); k.hunt = true;
    k.vx = (p.x + off() - k.x) / T; k.vy = (p.y + off() - k.y) / T; k.vz = (p.z + off() - k.z) / T;
  }
  newRing() { const a = this.rnd() * 6.283, d = 30 + this.rnd() * 90, p = this.ahead(320, Math.cos(a) * d, Math.sin(a) * d), l = Math.hypot(p.x, p.y, p.z); this.ring = { ...p, nx: p.x / l, ny: p.y / l, nz: p.z / l, t: 0 }; }
  // Rocks bounce off each other. An eighth of them is looked at in every step.
  bounce() {
    const l = this.rocks; for (let i = this.turnNo++ % 8; i < l.length; i += 8) { const a = l[i]; for (const b of l) {
      if (a === b) continue; const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, min = a.r + b.r; if (Math.abs(x) > min || Math.abs(y) > min || Math.abs(z) > min) continue; const d = Math.hypot(x, y, z) || 1; if (d >= min) continue;
      const nx = x / d, ny = y / d, nz = z / d, hit = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny + (b.vz - a.vz) * nz, A = a.r ** 3, B = b.r ** 3, wa = B / (A + B), wb = 1 - wa, gap = Math.min(min - d, 0.8);
      a.x -= nx * gap * wa; a.y -= ny * gap * wa; a.z -= nz * gap * wa; b.x += nx * gap * wb; b.y += ny * gap * wb; b.z += nz * gap * wb;
      if (hit < 0) { const j = hit * 1.6; a.vx += nx * j * wa; a.vy += ny * j * wa; a.vz += nz * j * wa; b.vx -= nx * j * wb; b.vy -= ny * j * wb; b.vz -= nz * j * wb; }
    } }
  }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  step(dt) {
    const k = this.stick, s = this.set, { f, r, u } = this; this.t += dt; this.safe = Math.max(0, this.safe - dt);
    const sector = 1 + Math.floor(this.t / SECTOR); if (sector > this.sector) { this.sector = sector; for (let i = 0; i < 12 && this.rocks.length < MOST; i++) this.rocks.push(this.enter({})); this.event('sector', sector); }
    this.turn = toward(this.turn, k.x * TURN, dt * 7); this.nose = toward(this.nose, k.y * NOSE, dt * 7); this.roll = -this.turn / TURN * BANK;
    this.steer(f, r, u, dt);
    this.trim(); if (u.y < -0.15) this.flipped = true; else if (u.y > 0.05) this.flipped = false;   // up is always away from the planet
    this.speed = toward(this.speed, s.speed * (1 + Math.min(0.7, (sector - 1) * 0.07)) * (k.boost ? 1.6 : 1), dt * 2);
    const v = this.speed, mx = f.x * v, my = f.y * v, mz = f.z * v; this.score += v * dt * (k.boost ? 1.5 : 1);
    if ((this.aimIn -= dt) <= 0) { this.aim(); this.aimIn = Math.max(0.55, s.aim * 0.92 ** (sector - 1)) * (0.6 + this.rnd() * 0.8); }
    this.bounce();
    const to = this.goal; if (to) { to.x -= mx * dt; to.y -= my * dt; to.z -= mz * dt; for (const q of [...this.gates, ...this.past]) if (q !== this.ring) { const a = q.x * q.nx + q.y * q.ny + q.z * q.nz; q.x -= mx * dt; q.y -= my * dt; q.z -= mz * dt; if (q.lost && a > 0 !== q.x * q.nx + q.y * q.ny + q.z * q.nz > 0 && Math.hypot(q.x, q.y, q.z) < GATE) { this.past.splice(this.past.indexOf(q), 1); this.rings++; this.extend(-1); this.event('found'); } }
      for (const q of this.gates) { const v = Math.cos(this.t * q.w + q.at) * q.w * (s.sway || 0) * dt; q.x += q.sx * v; q.y += q.sy * v; q.z += q.sz * v; if (!q.guarded && Math.hypot(q.x, q.y, q.z) < FAR - 15) this.guard(q); }
      if (!this.gates.length && Math.hypot(to.x, to.y, to.z) < NEAR) { this.over = this.arrived = true; this.warned.length = 0; this.event('arrived'); return; } }

    this.warned.length = 0;
    for (const q of this.rocks) {
      const wx = q.vx - mx, wy = q.vy - my, wz = q.vz - mz; q.x += wx * dt; q.y += wy * dt; q.z += wz * dt;
      const d = Math.hypot(q.x, q.y, q.z), front = dot(q, f) > 0; q.warn = 0;
      if (d > FAR) { this.enter(q); continue; }
      const gap = d < q.r * 1.2 + 12 ? d - reach(q, this.t) - SHIP : 99;
      if (gap < 0) {
        const at = { x: q.x, y: q.y, z: q.z, r: q.r }; this.enter(q); if (this.safe) { this.event('smash', at); continue; }
        this.lives--; this.safe = SAFE; this.event('hit', at); if (!this.lives) { this.over = true; this.event('dead'); return; } continue;
      }
      if (q.front && !front && gap < 7 && !this.safe) { this.close++; this.score += 100; this.event('close'); }
      q.front = front;
      // Only a rock that stays on course for a moment is marked, so that a turn does not light up everything it sweeps over.
      const w2 = wx * wx + wy * wy + wz * wz, when = -(q.x * wx + q.y * wy + q.z * wz) / w2, meet = when > 0 && when < WARN + q.r / v && Math.hypot(q.x + wx * when, q.y + wy * when, q.z + wz * when) < q.r + SHIP + (q.sure > 0.12 ? 2 : 0.5);
      q.sure = Math.max(0, Math.min(0.3, q.sure + (meet ? dt : -dt * 1.5))); if (q.sure > 0.12 && when > 0) { q.warn = Math.max(0.01, when); this.warned.push(q); }
    }
    const g = this.ring; if (!g) { if (!to && (this.ringIn -= dt) <= 0) this.newRing(); return; }
    const side = () => g.x * g.nx + g.y * g.ny + g.z * g.nz, was = side(); g.t += dt; g.x -= mx * dt; g.y -= my * dt; g.z -= mz * dt; const l = Math.hypot(g.x, g.y, g.z);
    if (was > 0 !== side() > 0 && l < this.wide) { if (to) this.wide = GATE; this.gates.shift(); this.ring = this.gates[0] || null; this.ringIn = 2.5; const back = !to && this.lives < HULL; if (back) this.lives++; this.rings++; this.score += 500; this.event('ring', back); }
    // Flown past: it does not count, and the next ring, a bigger one, is the one to reach. One that takes long grows.
    else if (to) { if (side() <= 0) { g.lost = true; this.past.push(this.gates.shift()); if (this.past.length > 8) this.past.shift(); this.extend(); this.wide = Math.min(41, Math.max(this.wide, GATE) + 8); this.event('missed'); } else if (g.t > 25) this.wide = Math.min(60, this.wide + dt * 2); }
    else if (l > 420) { this.ring = null; this.ringIn = 1.5; }
  }
  // A life lost to something else than a rock.
  hurt(why) { if (this.over) return; this.lives--; this.safe = SAFE; this.event('hit', { ...this.ahead(6), r: 3, why }); if (!this.lives) { this.over = true; this.event('dead'); } }
  hud() { return this.gates.length ? [`${this.rings}/${this.all}`, 'rings'] : [Math.floor(this.left()).toLocaleString('en-US'), 'to go']; }
  // The way still to go, and the part of it that is done.
  left() { const g = this.goal; return Math.max(0, Math.hypot(g.x, g.y, g.z) - NEAR); }
  done() { return this.all ? this.rings / (this.all + 1) : 1 - this.left() / (this.goal.far - NEAR); }
  // Keeps the three directions square to each other after many small turns.
  trim() {
    const { f, r, u } = this, unit = a => { const l = Math.hypot(a.x, a.y, a.z); a.x /= l; a.y /= l; a.z /= l; }; unit(f); const d = dot(r, f); for (const i of ['x', 'y', 'z']) r[i] -= f[i] * d; unit(r);
    u.x = r.y * f.z - r.z * f.y; u.y = r.z * f.x - r.x * f.z; u.z = r.x * f.y - r.y * f.x;
  }
}

// From how far the joystick is pushed (0 to 1 each way) to the steering: nothing right at the middle, gentle near it, everything at the edge of the circle.
export function push(x, y) { const m = Math.hypot(x, y), v = Math.min(1, Math.max(0, m - 0.08) / 0.87) ** 1.25; return v ? { x: x / m * v, y: y / m * v } : { x: 0, y: 0 }; }

// A simple pilot for the tests: turns away from the nearest danger, otherwise toward the ring or the goal.
export function autopilot(e, rings = true, pull = 4) {   // pull: how hard it steers for a small error; a slow hand has to be gentle
  const w = [...e.warned].sort((x, y) => x.warn - y.warn)[0], one = v => Math.max(-1, Math.min(1, v)); let x = 0, y = 0; const to = ((rings || e.gates.length) && e.ring) || e.goal;
  if (w) { x = -dot(w, e.r) || 1; y = -dot(w, e.u); const m = Math.hypot(x, y); x /= m; y /= m; } else if (to) { const on = dot(to, e.f), far = Math.max(1, on), off = Math.hypot(dot(to, e.r), dot(to, e.u)); if (e.gates.length && on < off && Math.hypot(on, off) < 150) { e.stick.x = e.stick.y = 0; return; }   // too close to turn to: first away from it
    x = one(dot(to, e.r) / far * pull); y = one(dot(to, e.u) / far * pull); }
  e.stick.x = x; e.stick.y = y;
}
