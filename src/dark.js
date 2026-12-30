// Waking up: a dark ship to float through with a flashlight, and three things to find before the air is gone. Rules only.
// It has the same outside as a Flight, but this time the pilot moves and the ship stays: x, y, z is where the pilot is.
import { Flight } from './flight.js';
const TURN = 1.25, NOSE = 1, PUSH = 11, DRAG = 1.25, BODY = 1, REACH = 3;
// The rooms and the ways between them, as boxes: [x from, to, y from, to, z from, to]. needs: closed until so many things were found.
export const ROOMS = {
  bed: { box: [-6, 6, -4, 4, -7, 7] }, hall: { box: [-2.4, 2.4, -2.4, 2.4, -26, -7], way: 2 }, hub: { box: [-7, 7, -5, 5, -40, -26] },
  right: { box: [7, 16, -2.2, 2.2, -35.2, -30.8], way: 0 }, power: { box: [16, 28, -4, 4, -39, -27] },
  left: { box: [-16, -7, -2.2, 2.2, -35.2, -30.8], way: 0, needs: 1 }, store: { box: [-31, -16, -6, 6, -41, -25] },
  front: { box: [-2.4, 2.4, -2.4, 2.4, -53, -40], way: 2, needs: 2 }, bridge: { box: [-7, 7, -4, 4.5, -67, -53] },
};
const LINKS = [['bed', 'hall', [0, 0, -7]], ['hall', 'hub', [0, 0, -26]], ['hub', 'right', [7, 0, -33]], ['right', 'power', [16, 0, -33]], ['hub', 'left', [-7, 0, -33]], ['left', 'store', [-16, 0, -33]], ['hub', 'front', [0, 0, -40]], ['front', 'bridge', [0, 0, -53]]];
export const THINGS = [{ name: 'Power switch', room: 'power', at: [27, 0.4, -33] }, { name: 'Air bottle', room: 'store', at: [-28.4, 3.2, -38] }, { name: 'Photo', room: 'bridge', at: [1.2, 0.3, -62] }];
// The ship of Knock: rooms over and under each other, around a tall one in the middle.
const ROOMS2 = {
  lock: { box: [-5, 5, -4, 4, -5, 6] }, hall: { box: [-2.4, 2.4, -2.4, 2.4, -20, -5], way: 2 }, core: { box: [-8, 8, -12, 12, -36, -20] },
  up: { box: [-3, 3, 12, 22, -31, -25], way: 1 }, nest: { box: [-7, 7, 22, 32, -35, -21] },
  down: { box: [-3, 3, -22, -12, -31, -25], way: 1, needs: 1 }, garden: { box: [-10, 10, -33, -22, -38, -18] },
  front: { box: [-2.4, 2.4, -2.4, 2.4, -50, -36], way: 2, needs: 2 }, eye: { box: [-7, 7, -5, 5, -64, -50] },
};
const LINKS2 = [['lock', 'hall', [0, 0, -5]], ['hall', 'core', [0, 0, -20]], ['core', 'up', [0, 12, -28]], ['up', 'nest', [0, 22, -28]], ['core', 'down', [0, -12, -28]], ['down', 'garden', [0, -22, -28]], ['core', 'front', [0, 0, -36]], ['front', 'eye', [0, 0, -50]]];
const THINGS2 = [{ name: 'Light wheel', room: 'nest', at: [0, 28, -34] }, { name: 'Air plant', room: 'garden', at: [8, -29, -34] }, { name: 'Jar', room: 'eye', at: [0.8, 0.2, -59.5] }];
// loose: the room where things float around. view: how steep the pilot can look. notes: what is written when something is found.
export const MAPS = {
  home: { rooms: ROOMS, links: LINKS, things: THINGS, loose: 'store', view: 0.85, start: [0, 0.6, 3.5], notes: ['Power is back', 'You can breathe', 'Come home'] },
  knock: { rooms: ROOMS2, links: LINKS2, things: THINGS2, loose: 'garden', view: 2, start: [0, 0, 3.5], notes: ['There is light', 'You can breathe', 'It hums'] },
};
export class Dark {
  // set: air (seconds of it), map (which ship). event: find (0 power, 1 air, 2 photo), thin (the air is low), bump, hit ({ why }), dead, arrived
  constructor(set, event = () => {}, rnd = Math.random) {
    Object.assign(this, { set, event, rnd, scene: 'dark', t: 0, roll: 0, turn: 0, nose: 0, lives: 3, score: 0, rings: 0, close: 0, safe: 0, over: false, arrived: false, flipped: false, rocks: [], warned: [], gates: [], ring: null, goal: null, all: 0, speed: 0, v: { x: 0, y: 0, z: 0 }, air: 1, found: 0, last: 0, beat: 0 });
    this.place = set.map ? 'dark-' + set.map : 'dark'; const map = this.map = MAPS[set.map || 'home']; [this.x, this.y, this.z] = map.start; this.r = { x: 1, y: 0, z: 0 }; this.u = { x: 0, y: 1, z: 0 }; this.f = { x: 0, y: 0, z: -1 }; this.stick = { x: 0, y: 0, boost: false }; this.back = { x: 260, y: 60, z: -900 };
    // Boxes that float around in the store room.
    this.crates = Array.from({ length: 7 }, (_, i) => ({ x: -18.5 - (i % 4) * 3.1, y: ((i * 37) % 9) - 4, z: -28 - ((i * 53) % 11), vx: (rnd() - 0.5) * 0.5, vy: (rnd() - 0.5) * 0.5, vz: (rnd() - 0.5) * 0.5, r: 0.9 + (i % 3) * 0.25, a: rnd() * 6, s: (rnd() - 0.5) * 0.6 })); if (set.map) { const b = map.rooms[map.loose].box; for (const c of this.crates) { c.x = b[0] + 2 + rnd() * (b[1] - b[0] - 4); c.y = b[2] + 2 + rnd() * (b[3] - b[2] - 4); c.z = b[4] + 2 + rnd() * (b[5] - b[4] - 4); } }
  }
  isOpen(n) { return this.found >= (this.map.rooms[n].needs || 0); }
  // Which room a place is in, with space for the pilot. A way reaches a little into the rooms at its ends.
  room(x, y, z) { const p = [x, y, z]; for (const [n, { box: b, way }] of Object.entries(this.map.rooms)) if (this.isOpen(n) && [0, 1, 2].every(i => { const m = way === i ? -BODY - 0.1 : BODY; return p[i] > b[i * 2] + m && p[i] < b[i * 2 + 1] - m; })) return n; return ''; }
  get thing() { return this.map.things[this.found]; }
  // Where to float next: the thing itself, or the opening on the way to its room.
  get guide() {
    const to = this.thing; if (!to) return null; const from = this.here || this.map.links[0][0]; if (from === to.room) return to.at; const seen = { [from]: null }, q = [from];
    while (q.length) { const a = q.shift(); for (const [m, n, at] of this.map.links) { const b = m === a ? n : n === a ? m : ''; if (!b || b in seen || !this.isOpen(b)) continue; seen[b] = [a, at]; if (b === to.room) { let k = b, p = at; while (seen[k][0] !== from) { k = seen[k][0]; p = seen[k][1]; } const near = Math.hypot(p[0] - this.x, p[1] - this.y, p[2] - this.z) < 2.6; return near ? this.beyond(p, k) : p; } q.push(b); } } return to.at;
  }
  beyond(p, room) { const b = this.map.rooms[room].box; return p.map((v, i) => { const m = (b[i * 2] + b[i * 2 + 1]) / 2 - v; return Math.abs(m) < 2 ? v : Math.max(b[i * 2], Math.min(b[i * 2 + 1], v + Math.sign(m) * 5)); }); }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 60) this.step(Math.min(left, 1 / 60)); }
  step(dt) {
    const k = this.stick, { f, r, u, v } = this, to = 1 - Math.exp(-dt * 7); this.t += dt;
    this.turn += (k.x * TURN - this.turn) * to; const stop = (f.y > this.map.view && k.y > 0) || (f.y < -this.map.view && k.y < 0); this.nose += ((stop ? 0 : k.y * NOSE) - this.nose) * to; Flight.prototype.steer.call(this, f, r, u, dt); Flight.prototype.trim.call(this); this.roll = -this.turn * 0.09;
    const drag = Math.exp(-DRAG * dt); for (const i of ['x', 'y', 'z']) v[i] = (v[i] + (k.boost ? f[i] * PUSH * dt : 0)) * drag;
    // Along the walls it slides; straight into one it bounces softly.
    for (const i of ['x', 'y', 'z']) { const n = { x: this.x, y: this.y, z: this.z }; n[i] += v[i] * dt; if (this.room(n.x, n.y, n.z)) this[i] = n[i]; else { if (Math.abs(v[i]) > 3.5) this.event('bump', Math.abs(v[i])); v[i] *= -0.3; } }
    this.here = this.room(this.x, this.y, this.z); this.speed = Math.hypot(v.x, v.y, v.z);
    const B = this.map.rooms[this.map.loose].box; for (const c of this.crates) { c.a += c.s * dt; for (const [i, n] of [['x', 0], ['y', 2], ['z', 4]]) { c[i] += c['v' + i] * dt; if (c[i] < B[n] + c.r + 0.3 || c[i] > B[n + 1] - c.r - 0.3) { c['v' + i] *= -1; c[i] = Math.max(B[n] + c.r + 0.3, Math.min(B[n + 1] - c.r - 0.3, c[i])); } c['v' + i] *= Math.abs(c['v' + i]) > 0.5 ? 0.99 : 1; }
      const x = c.x - this.x, y = c.y - this.y, z = c.z - this.z, d = Math.hypot(x, y, z) || 1; if (d < c.r + BODY + 0.2) { const p = Math.max(1.2, this.speed); c.vx = x / d * p; c.vy = y / d * p; c.vz = z / d * p; c.s = (this.rnd() - 0.5) * 3; for (const [i, q] of [['x', x], ['y', y], ['z', z]]) v[i] -= q / d * p * 0.35; if (this.t - this.last > 0.6) { this.last = this.t; this.event('bump', 4); } } }
    const q = this.thing; if (q && this.here === q.room && Math.hypot(q.at[0] - this.x, q.at[1] - this.y, q.at[2] - this.z) < REACH) { this.found++; if (this.found === 2) this.air = 1; this.event('find', this.found - 1); if (this.found === 3) { this.over = this.arrived = true; this.event('arrived'); return; } }
    if (this.found < 2) { const was = this.air; this.air = Math.max(0, was - dt / this.set.air); if (was >= 0.3 && this.air < 0.3) this.event('thin'); if (!this.air) { this.lives = 0; this.over = true; this.event('hit', { x: 0, y: 0, z: -6, r: 3, why: 'No air left' }); this.event('dead'); } }
  }
  done() { return this.found / 3; }
  left() { return 3 - this.found; }
  hud() { return this.found > 1 ? ['2 of 3', 'found'] : [Math.ceil(this.air * 100) + '%', 'air']; }
}
