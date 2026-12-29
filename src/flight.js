// The asteroid flight: rules only, no drawing. The ship stays at the origin and the rocks move past it.
// Directions: x right, y up, -z ahead when yaw is 0. yaw grows to the left, pitch grows upward, roll grows when banking left.
export const FLIGHTS = {
  easy: { n: 90, speed: 42, aim: 7, drift: 2 },
  normal: { n: 170, speed: 54, aim: 3.2, drift: 5 },
  hard: { n: 240, speed: 68, aim: 1.7, drift: 9 },
};
export const MOST = 300, FAR = 360, SHIP = 2.2, RING = 14, HULL = 3, BANK = 0.75;
const TURN = 0.85, NOSE = 0.8, STEEP = 1.05, SAFE = 2.4, SECTOR = 30, WARN = 2.4;
const toward = (a, b, k) => a + (b - a) * (1 - Math.exp(-k));

export class Flight {
  // event: hit (rock), dead, ring (true when it gave a life back), close, sector
  constructor(level, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set: FLIGHTS[level], event, rnd, t: 0, yaw: 0, pitch: 0, roll: 0, turn: 0, nose: 0, lives: HULL, score: 0, rings: 0, close: 0, sector: 1, safe: 4, over: false, aimIn: 5, ring: null, ringIn: 3, warned: [] });
    this.keys = { left: false, right: false, up: false, down: false, boost: false, brake: false };
    this.speed = this.set.speed; this.look();
    this.rocks = []; while (this.rocks.length < this.set.n) this.rocks.push(this.scatter({}));
  }
  look() { const c = Math.cos(this.pitch); this.f = { x: -Math.sin(this.yaw) * c, y: Math.sin(this.pitch), z: -Math.cos(this.yaw) * c }; }
  // Two directions across the line of flight.
  across() { const y = this.yaw, p = this.pitch; return [{ x: Math.cos(y), y: 0, z: -Math.sin(y) }, { x: Math.sin(y) * Math.sin(p), y: Math.cos(p), z: Math.cos(y) * Math.sin(p) }]; }
  ahead(far, side, up) { const [a, b] = this.across(), f = this.f; return { x: f.x * far + a.x * side + b.x * up, y: f.y * far + a.y * side + b.y * up, z: f.z * far + a.z * side + b.z * up }; }
  stone(k, r) {
    const R = this.rnd, d = this.set.drift; k.r = r ?? (R() < 0.03 ? 22 + R() * 14 : 2.5 + 10 * R() ** 2); k.big = k.r > 20;
    k.vx = (R() - 0.5) * d * 2; k.vy = (R() - 0.5) * d * 2; k.vz = (R() - 0.5) * d * 2; k.look = Math.floor(R() * 3); k.tone = R(); k.spin = (R() - 0.5) * 1.6; k.ax = R() * 6.28; k.front = true; return k;
  }
  // At the start: anywhere, but with a clear way ahead.
  scatter(k) {
    for (;;) { const q = [0, 1, 2].map(() => (this.rnd() * 2 - 1) * FAR), d = Math.hypot(...q), side = Math.hypot(q[0], q[1]); if (d > FAR || d < 60 || (side < 45 && q[2] < 0)) continue; [k.x, k.y, k.z] = q; return this.stone(k); }
  }
  // Later: in from the far edge ahead, evenly over what the ship flies into.
  enter(k) { const a = this.rnd() * 6.283, d = Math.sqrt(this.rnd()) * FAR * 0.95; Object.assign(k, this.ahead(Math.sqrt(FAR * FAR - d * d) * 0.99, Math.cos(a) * d, Math.sin(a) * d)); return this.stone(k); }
  // One rock right in the way, so that flying straight is never safe. It takes the place of the one farthest behind.
  aim() {
    let k = null, least = -30; for (const q of this.rocks) { const d = q.x * this.f.x + q.y * this.f.y + q.z * this.f.z; if (d < least) { least = d; k = q; } } if (!k) return;
    Object.assign(k, this.ahead(FAR * 0.97, (this.rnd() - 0.5) * 12, (this.rnd() - 0.5) * 12)); this.stone(k, 5 + this.rnd() * 7); k.vx *= 0.2; k.vy *= 0.2; k.vz *= 0.2;
  }
  newRing() {
    const a = this.rnd() * 6.283, d = 30 + this.rnd() * 80, p = this.ahead(300, Math.cos(a) * d, Math.sin(a) * d * 0.6), l = Math.hypot(p.x, p.y, p.z);
    this.ring = { ...p, nx: p.x / l, ny: p.y / l, nz: p.z / l };
  }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  step(dt) {
    const k = this.keys, s = this.set; this.t += dt; this.safe = Math.max(0, this.safe - dt);
    const sector = 1 + Math.floor(this.t / SECTOR); if (sector > this.sector) { this.sector = sector; for (let i = 0; i < 12 && this.rocks.length < MOST; i++) this.rocks.push(this.enter({})); this.event('sector', sector); }
    // Steering: the ship banks first, and the bank turns it, as in a plane.
    this.roll = toward(this.roll, (k.left - k.right) * BANK, dt * 5); this.turn = this.roll / BANK * TURN;
    this.nose = toward(this.nose, (k.up - k.down) * NOSE, dt * 7);
    this.yaw += this.turn * dt; this.pitch = Math.max(-STEEP, Math.min(STEEP, this.pitch + this.nose * dt)); if (k.up === k.down) this.pitch *= Math.exp(-dt * 0.3);
    this.speed = toward(this.speed, s.speed * (1 + Math.min(0.5, (sector - 1) * 0.07)) * (k.boost && !k.brake ? 1.65 : k.brake && !k.boost ? 0.55 : 1), dt * 2);
    this.look(); const f = this.f, v = this.speed, mx = f.x * v, my = f.y * v, mz = f.z * v; this.score += v * dt;
    if ((this.aimIn -= dt) <= 0) { this.aim(); this.aimIn = Math.max(0.8, s.aim * 0.9 ** (sector - 1)) * (0.6 + this.rnd() * 0.8); }

    this.warned.length = 0;
    for (const q of this.rocks) {
      const wx = q.vx - mx, wy = q.vy - my, wz = q.vz - mz; q.x += wx * dt; q.y += wy * dt; q.z += wz * dt;
      const d = Math.hypot(q.x, q.y, q.z), front = q.x * f.x + q.y * f.y + q.z * f.z > 0, gap = d - q.r - SHIP; q.warn = 0;
      if (d > FAR) { this.enter(q); continue; }
      if (gap < 0 && !this.safe) { this.lives--; this.safe = SAFE; this.event('hit', { x: q.x, y: q.y, z: q.z, r: q.r }); this.enter(q); if (!this.lives) { this.over = true; this.event('dead'); return; } continue; }
      if (q.front && !front && gap > 0 && gap < 7 && !this.safe) { this.close++; this.score += 100; this.event('close'); }
      q.front = front;
      const w2 = wx * wx + wy * wy + wz * wz, when = -(q.x * wx + q.y * wy + q.z * wz) / w2;
      if (when > 0 && when < WARN + q.r / v && Math.hypot(q.x + wx * when, q.y + wy * when, q.z + wz * when) < q.r + SHIP + 1) { q.warn = when; this.warned.push(q); }
    }
    const g = this.ring;
    if (!g) { if ((this.ringIn -= dt) <= 0) this.newRing(); return; }
    const was = g.x * g.nx + g.y * g.ny + g.z * g.nz; g.x -= mx * dt; g.y -= my * dt; g.z -= mz * dt; const now = g.x * g.nx + g.y * g.ny + g.z * g.nz;
    if (was > 0 && now <= 0) {
      const inside = Math.hypot(g.x, g.y, g.z) < RING; this.ring = null; this.ringIn = 3;
      if (inside) { const back = this.lives < HULL; if (back) this.lives++; this.rings++; this.score += 500; this.event('ring', back); }
    } else if (Math.hypot(g.x, g.y, g.z) > 480) { this.ring = null; this.ringIn = 2; }
  }
}

// A simple pilot for the tests: turns away from the nearest danger, otherwise toward the ring.
export function autopilot(e, rings = true) {
  const k = e.keys, [a, b] = e.across(), dot = (p, q) => p.x * q.x + p.y * q.y + p.z * q.z; Object.assign(k, { left: false, right: false, up: false, down: false });
  const w = [...e.warned].sort((x, y) => x.warn - y.warn)[0]; let x = 0, y = 0;
  if (w) { x = -dot(w, a) || 1; y = -dot(w, b); if (Math.abs(x) > Math.abs(y)) y = 0; else x = 0; }
  else if (rings && e.ring) { const far = Math.max(1, dot(e.ring, e.f)); x = dot(e.ring, a) / far; y = dot(e.ring, b) / far; if (Math.abs(x) < 0.04) x = 0; if (Math.abs(y) < 0.04) y = 0; }
  k.right = x > 0; k.left = x < 0; k.up = y > 0; k.down = y < 0;
}
