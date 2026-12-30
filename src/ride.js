// What every ride of part two has in common. It has the same outside as a Flight: stick { x, y, boost }, f, r, u, lives, hud()... x, y, z is where the pilot is (forward is -z).
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export class Ride {
  constructor(scene, set, event = () => {}, rnd = Math.random) {
    Object.assign(this, { scene, set, event, rnd, t: 0, roll: 0, turn: 0, nose: 0, lives: 3, score: 0, rings: 0, close: 0, safe: 0, over: false, arrived: false, flipped: false, rocks: [], warned: [], gates: [], ring: null, goal: null, all: 0, speed: 0, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vel: { x: 0, y: 0, z: 0 }, stick: { x: 0, y: 0, boost: false }, f: { x: 0, y: 0, z: -1 }, r: { x: 1, y: 0, z: 0 }, u: { x: 0, y: 1, z: 0 } });
  }
  // Where the nose points: from yaw (to the right) and pitch (up).
  face() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), p = Math.sin(this.pitch), q = Math.cos(this.pitch); Object.assign(this.f, { x: s * q, y: p, z: -c * q }); Object.assign(this.r, { x: c, y: 0, z: s }); Object.assign(this.u, { x: -s * p, y: q, z: c * p }); }
  // Turns toward a direction, a part of the way.
  toward(yaw, pitch, k) { const d = turn(this.yaw, yaw); this.yaw += d * k; this.pitch += (pitch - this.pitch) * k; return d; }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  step(dt) { this.t += dt; this.safe = Math.max(0, this.safe - dt); const k = this.stick, to = 1 - Math.exp(-dt * 7); this.turn += (k.x - this.turn) * to; this.nose += (k.y - this.nose) * to; this.move(dt); this.face(); this.speed = Math.hypot(this.vel.x, this.vel.y, this.vel.z); }
  lose(why) { if (this.safe || this.over) return false; this.lives--; this.safe = 1.8; this.event('hit', { x: this.f.x * 6, y: this.f.y * 6, z: this.f.z * 6, r: 3, why }); if (!this.lives) this.fail(); return true; }
  fail() { this.over = true; this.warned.length = 0; this.event('dead'); }
  win() { this.over = this.arrived = true; this.warned.length = 0; this.event('arrived'); }
  left() { return 1; }
}
