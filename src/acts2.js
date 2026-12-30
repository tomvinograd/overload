// Four more ways to play, on the frozen world of Knock. Rules only; the pictures are in scenes4.js.
import { Ride, clamp, soft, turn } from './ride.js';

// ---- 1. The river of ice: sliding down a round channel. Lean into the bends, jump over the cracks, but not where the ice hangs low. ----
export const PIPE = 15, EYE = 2.6, JUMP = 15, FALL = 26, AIR = 2 * JUMP / FALL;
export class Slide extends Ride {
  // set: far, speed, more (how much faster it gets), bend, gap (length of a crack, as a part of a jump), every (seconds between two things)
  constructor(set, ...a) { super('slide', set, ...a); Object.assign(this, { s: 0, a: 0, va: 0, h: 0, vh: 0, safe: 2, things: [] }); this.lay(); this.where(); }
  pace(s) { return this.set.speed * (1 + this.set.more * clamp(s / this.set.far, 0, 1)); }
  // The middle of the channel: x and y there, and how x and y change.
  mid(s) { const b = this.set.bend, k = soft(0, 160, s); return { x: k * b * (58 * Math.sin(s / 190) + 26 * Math.sin(s / 83 + 1)), y: -s * 0.2 - 7 * Math.sin(s / 95) }; }
  slope(s) { const a = this.mid(s - 1), b = this.mid(s + 1); return { x: (b.x - a.x) / 2, y: (b.y - a.y) / 2 }; }
  // A place in the channel: angle from the bottom, and how far from the ice.
  spot(s, a, h = 0) { const m = this.mid(s), d = this.slope(s), q = PIPE - h, l = Math.hypot(1, d.x), k = Math.sin(a) * q; return { x: m.x + k / l, y: m.y + PIPE - Math.cos(a) * q, z: -s + k * d.x / l }; }
  // things: crack { s, l }, low ice { s, l } (only dangerous in the air), posts { s, a, r }, and balls that roll from side to side { s, w, from, r }
  lay() {
    const R = this.rnd; let s = 230, last = ''; while (s < this.set.far - 90) {
      const v = this.pace(s), full = v * AIR; let kind = R() < 0.42 ? 'crack' : R() < 0.6 ? 'posts' : 'ball'; if (kind === last && kind !== 'crack') kind = 'crack'; last = kind;
      if (kind === 'crack') { const l = full * this.set.gap * (0.85 + R() * 0.15); this.things.push({ kind, s, l }); const free = full - l; if (R() < 0.55) this.things.push({ kind: 'low', s: s + l + free * 0.75 + 6, l: 34 }); else if (R() < 0.6) this.things.push({ kind: 'low', s: s - free * 0.8 - 40, l: 34 }); s += l; }
      if (kind === 'posts') { const open = (R() - 0.5) * 1.5; for (const a of [-1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05]) if (Math.abs(a - open) > 0.3 && Math.abs(a - open) < 0.95) this.things.push({ kind: 'post', s: s + (R() - 0.5) * 8, a, r: 1.5 + R() * 0.5, look: R() }); }
      if (kind === 'ball') for (const n of [0, 1]) this.things.push({ kind, s: s + n * v * 0.45, w: (2.1 + R() * 0.9) * (n ? -1 : 1), from: R() * 6, r: 3 });
      s += v * this.set.every * (0.85 + R() * 0.3);
    } this.things.sort((a, b) => a.s - b.s);
  }
  angle(q, t = this.t) { return q.kind === 'ball' ? 0.85 * Math.sin(q.from + t * q.w) : q.a; }
  where() { const d = this.slope(this.s); Object.assign(this, this.spot(this.s, this.a, EYE + this.h)); this.yaw = Math.atan2(d.x, 1); this.pitch = Math.atan2(d.y, 1) - 0.03 + this.vh * 0.004; this.vel = { x: d.x * this.v, y: d.y * this.v, z: -this.v }; }
  move(dt) {
    const v = this.v = this.pace(this.s), k = this.stick, up = this.h > 0 || this.vh > 0, x = s => this.mid(s).x, bend = (x(this.s + 2) - 2 * x(this.s) + x(this.s - 2)) / 4, was = this.s; this.s += v * dt;
    // The bends push outward, the ice pulls back to the middle. In the air there is little to push against.
    this.va += ((up ? k.x * 9 : k.x * 40 - 23 * Math.sin(this.a)) - bend * v * v * (up ? 0.5 : 1)) / PIPE * dt - this.va * (up ? 0.1 : 1) * dt; this.a += this.va * dt; if (Math.abs(this.a) > 1.25) { this.a = Math.sign(this.a) * 1.25; this.va *= -0.3; }
    if (k.boost && !this.was && !up) { this.vh = JUMP; this.event('jump'); } this.was = k.boost; if (up || this.vh > 0) { this.h += this.vh * dt; this.vh -= FALL * dt; if (this.h <= 0) { this.h = this.vh = 0; this.event('thud'); } }
    this.roll = -this.a * 0.55; this.warned.length = 0; this.over1 = null;
    for (const q of this.things) {
      if (q.s + (q.l || 0) < was - 2) continue; if (q.s - this.s > v * 2.2) break; const a = this.angle(q), into = this.s >= q.s && this.s <= q.s + (q.l || 0);
      if (q.kind === 'crack') { if (into && this.h <= 0 && !q.hit) { q.hit = true; this.safe = 0; this.lose('Into the crack'); if (this.over) return; this.s = q.s + q.l + 2; this.va = 0; } continue; }
      if (q.kind === 'low') { if (into && this.h > 1.1 && this.lose('Into the low ice')) { this.vh = Math.min(this.vh, -4); if (this.over) return; } continue; }
      if (was <= q.s && this.s > q.s && Math.abs(a - this.a) * PIPE < q.r + 1.1 && this.h < 7) { if (this.lose('Into the ice') && this.over) return; }
      const t = (q.s - this.s) / v; if (t > 0 && t < 1.4 && Math.abs(this.angle(q, this.t + t) - this.a - this.va * t * 0.6) * PIPE < q.r + 1.6) { q.warn = t; this.warned.push(q); }
    }
    this.where(); if (this.s >= this.set.far) this.win();
  }
  done() { return clamp(this.s / this.set.far, 0, 1); }
  hud() { return [String(Math.max(0, Math.ceil((this.set.far - this.s) / 10) * 10)), 'to go']; }
}

// ---- 2. The light cannon: stones fall on three towers. A shot needs time to get there, so aim where the stone will be. ----
export const TOWERS = [{ x: -52, z: -150 }, { x: 0, z: -178 }, { x: 52, z: -150 }], TOP = 30, BOLT = 240, SHOT = 0.19;
export class Guard extends Ride {
  // set: count (stones), fall (seconds until one is down), every (seconds between two), weave (how far they swing), cool (how much of the cannon cools down in a second)
  constructor(set, ...a) { super('guard', set, ...a); Object.assign(this, { y: 34, tank: 1, stones: [], bolts: [], left: set.count, next: 2, wait: 0, id: 0, down: [false, false, false], marks: true }); this.pitch = 0.3; this.total = set.count; this.gone = 0; }
  aimAt() { const l = [0, 1, 2].filter(i => !this.down[i]); return l[Math.floor(this.rnd() * l.length)]; }
  add(from, time, big, r) { const w = this.aimAt(); if (w === undefined) return; const T = TOWERS[w]; this.stones.push({ id: this.id++, from, to: { x: T.x + (this.rnd() - 0.5) * 8, y: TOP - 6, z: T.z }, w, time, age: 0, big, r, a: this.rnd() * 6.283, s: 1.6 + this.rnd() * 1.2, look: Math.floor(this.rnd() * 3), x: from.x, y: from.y, z: from.z }); }
  // Where a stone is after some more seconds.
  at(q, more = 0) { const k = clamp((q.age + more) / q.time, 0, 1), w = this.set.weave * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k), a = q.a + (q.age + more) * q.s, m = i => q.from[i] + (q.to[i] - q.from[i]) * k; return { x: m('x') + Math.cos(a) * w, y: m('y') + Math.sin(a) * w * 0.5, z: m('z') }; }
  move(dt) {
    this.yaw = clamp(this.yaw + this.turn * 1.25 * dt, -1.1, 1.1); this.pitch = clamp(this.pitch + this.nose * 1.05 * dt, -0.2, 1.05); this.roll = -this.turn * 0.05; this.tank = Math.min(1, this.tank + this.set.cool * dt); this.wait -= dt; if (this.tank > 0.5) this.hot = false;
    if (this.stick.boost && this.wait <= 0 && !this.hot) { if (this.tank < SHOT) { this.hot = true; this.event('hot'); } else { this.tank -= SHOT; this.wait = 0.24; this.face(); const f = this.f; this.bolts.push({ x: f.x * 5, y: this.y + f.y * 5, z: f.z * 5, vx: f.x * BOLT, vy: f.y * BOLT, vz: f.z * BOLT, age: 0 }); this.event('fire'); } }
    const pace = 1 - 0.38 * (1 - this.left / this.total); if ((this.next -= dt) <= 0 && this.left > 0) { this.left--; const big = this.total - this.left > 4 && this.rnd() < 0.28; this.add({ x: (this.rnd() - 0.5) * 330, y: 190 + this.rnd() * 50, z: -190 - this.rnd() * 150 }, this.set.fall * pace * (big ? 1.25 : 1), big, big ? 11 : 6 + this.rnd() * 1.5); this.next = this.set.every * pace * (0.75 + this.rnd() * 0.5); }
    for (const q of this.stones) { q.age += dt; const p = this.at(q); Object.assign(q, { X: p.x, Y: p.y, Z: p.z }); }
    for (const b of [...this.bolts]) {
      b.age += dt; const px = b.x, py = b.y, pz = b.z; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; let hit = null; for (const q of this.stones) { const d = clamp(((q.X - px) * b.vx + (q.Y - py) * b.vy + (q.Z - pz) * b.vz) / (BOLT * BOLT), 0, dt); if (Math.hypot(px + b.vx * d - q.X, py + b.vy * d - q.Y, pz + b.vz * d - q.Z) < q.r + 5) { hit = q; break; } }
      if (hit) { this.bolts.splice(this.bolts.indexOf(b), 1); this.stones.splice(this.stones.indexOf(hit), 1); this.gone++; this.event('boom', { x: hit.X - this.x, y: hit.Y - this.y, z: hit.Z - this.z, big: hit.big }); if (hit.big) for (const s of [-1, 1]) this.add({ x: hit.X + s * 9, y: hit.Y, z: hit.Z }, Math.max(3, (hit.time - hit.age) * 1.15), false, 5.5); } else if (b.age > 2.4 || b.y < 0) this.bolts.splice(this.bolts.indexOf(b), 1);
    }
    this.warned.length = 0; for (const q of [...this.stones]) { q.x = q.X - this.x; q.y = q.Y - this.y; q.z = q.Z - this.z; const t = q.time - q.age; if (t < 2.6) { q.warn = Math.max(0.01, t); this.warned.push(q); } if (t > 0) continue; this.stones.splice(this.stones.indexOf(q), 1); if (this.down[q.w]) { this.event('dust', q); continue; } this.down[q.w] = true; this.safe = 0; this.event('tower', q); this.lose('A tower is hit'); if (this.over) return; for (const o of this.stones) if (o.w === q.w) { const w = this.aimAt(), p = this.at(o); Object.assign(o, { w, from: p, to: { x: TOWERS[w].x, y: TOP - 6, z: TOWERS[w].z }, time: Math.max(3, o.time - o.age + 1), age: 0 }); } }
    if (!this.left && !this.stones.length) this.win();
  }
  rest() { return this.left + this.stones.length; }
  done() { return clamp(1 - this.rest() / this.total, 0, 1); }
  hud() { return [String(this.rest()), this.rest() === 1 ? 'stone left' : 'stones left']; }
}

// ---- 3. The crane: every piece hangs on a rope and swings. Let it go so that it comes to rest on the tower, which sways. ----
export const TALL = 4.4, HANG = 15, WIDE = 5, DOWN = 42, FALLS = Math.sqrt(2 * HANG / DOWN), BACK = 24;
export class Crane extends Ride {
  // set: need (pieces), room (how far off the middle a piece may land), time (seconds for one), wind, sway (of the tower)
  constructor(set, ...a) { super('crane', set, ...a); Object.assign(this, { pile: [], tank: 1, X: 0, Z: 0, vx: 0, vz: 0, px: 0, pz: 0, wx: 0, wz: 0, fall: null, lost: [], view: 0 }); this.fresh(); this.look(); }
  get high() { return this.pile.length * TALL; }
  // The middle of the top of the tower: it leans to where the pieces lie, and sways more the taller it is.
  top(t = this.t) { const n = this.pile.length, q = this.pile.at(-1) || { x: 0, z: 0 }, s = this.set.sway * n / this.set.need; return { x: q.x + Math.sin(t * 0.9) * s, z: q.z + Math.sin(t * 0.67 + 1) * s * 0.7 }; }
  bend(i, t = this.t) { const s = this.set.sway * (i + 1) / this.set.need * Math.min(1, (i + 1) / Math.max(1, this.pile.length)); return { x: Math.sin(t * 0.9) * s, z: Math.sin(t * 0.67 + 1) * s * 0.7 }; }
  fresh() { const a = this.rnd() * 6.283; Object.assign(this, { X: Math.cos(a) * 15, Z: Math.sin(a) * 11, vx: 0, vz: 0, px: -Math.cos(a) * 4, pz: Math.sin(a) * 4, wx: 0, wz: 0, tank: 1 }); this.kind = this.pile.length; }
  get load() { return { x: this.X + this.px, z: this.Z + this.pz, vx: this.vx + this.wx, vz: this.vz + this.wz }; }
  get spot() { const l = this.load; return { x: l.x + l.vx * FALLS, z: l.z + l.vz * FALLS }; }
  wind() { return this.set.wind * (Math.sin(this.t * 0.8) + 0.6 * Math.sin(this.t * 1.7 + 2)); }
  look() { this.x = this.X * 0.6; this.y = this.view + HANG + 13; this.z = BACK + this.Z * 0.2; this.yaw = 0; this.pitch = -0.72; }
  move(dt) {
    const k = this.stick; this.view += (this.high - this.view) * Math.min(1, dt * 2.5); for (const q of [...this.lost]) { q.v += DOWN * dt; q.y -= q.v * dt; q.x += q.vx * dt; q.z += q.vz * dt; if (q.y < -60) this.lost.splice(this.lost.indexOf(q), 1); }
    const ax = k.x * 34 - this.vx * 1.5, az = -k.y * 34 - this.vz * 1.5; this.vx += ax * dt; this.vz += az * dt; this.X += this.vx * dt; this.Z += this.vz * dt; for (const [p, v, m] of [['X', 'vx', 22], ['Z', 'vz', 17]]) if (Math.abs(this[p]) > m) { this[p] = Math.sign(this[p]) * m; this[v] = 0; }
    this.vel = { x: this.vx * 0.6, y: 0, z: this.vz * 0.2 }; this.roll = -this.turn * 0.03;
    if (this.fall) {
      const q = this.fall; q.v += DOWN * dt; q.y -= q.v * dt; q.x += q.vx * dt; q.z += q.vz * dt; if (q.y <= this.high) {
        const t = this.top(), d = Math.hypot(q.x - t.x, q.z - t.z); this.fall = null; if (d > this.set.room) { this.lost.push({ ...q, vx: (q.x - t.x) * 1.6, vz: (q.z - t.z) * 1.6, v: 0 }); this.safe = 0; this.lose('It fell off'); if (this.over) return; } else { const s = this.bend(this.pile.length); this.pile.push({ x: q.x - s.x, z: q.z - s.z, kind: q.kind }); this.event('set', d < this.set.room * 0.35); if (this.pile.length >= this.set.need) return this.win(); } this.fresh();
      } this.look(); return;
    }
    // The load hangs on a rope: it stays behind when the crane starts, and goes on when it stops.
    const W = 2.4, w = this.wind(); this.wx += (-W * this.px - ax * 0.75 + w - this.wx * 0.4) * dt; this.wz += (-W * this.pz - az * 0.75 + w * 0.4 - this.wz * 0.4) * dt; this.px += this.wx * dt; this.pz += this.wz * dt; const l = Math.hypot(this.px, this.pz); if (l > 9) { this.px *= 9 / l; this.pz *= 9 / l; this.wx *= 0.9; this.wz *= 0.9; }
    this.tank = Math.max(0, this.tank - dt / this.set.time); if ((k.boost && !this.was) || !this.tank) { const q = this.load; this.fall = { x: q.x, z: q.z, y: this.high + HANG, vx: q.vx, vz: q.vz, v: 0, kind: this.kind }; this.event('letgo', !this.tank); } this.was = k.boost; this.look();
  }
  done() { return this.pile.length / this.set.need; }
  hud() { return [`${this.pile.length}/${this.set.need}`, 'pieces']; }
}

// ---- 4. The oldest one: a hall of pillars, and an eye that looks for whoever is there. Its light does not go through a pillar. ----
export const HALL = 52, LOOKS = -196, SPARK = LOOKS + 22, STEP = 9.5, RUN = 19, MOSSY = 14, DOOR = 10, SHADE = 24;
export class Sneak extends Ride {
  // set: wide (half of the light, where the pilot is), quick (how fast it moves), sharp (seconds in the light until it sees), keen (how often it looks near the pilot), ears (how much running it hears)
  constructor(set, ...a) { super('sneak', set, ...a); Object.assign(this, { y: 5, tank: 1, seen: 0, noise: 0, g: 40, goalX: -40, hold: 0, got: false, bob: 0, posts: [], heard: 0, safe: 2, stay: 0, stood: { x: 0, z: 0 } }); const R = this.rnd; for (let z = -20, i = 0; z > SPARK + 14; z -= 17, i++) { const n = 3, o = (R() - 0.5) * 16; for (let j = 0; j < n; j++) this.posts.push({ x: clamp((j - 1) * 33 + o + (i % 2 ? 15 : 0) + (R() - 0.5) * 9, -HALL + 5, HALL - 5), z: z + (R() - 0.5) * 6, r: 3.3 + R() * 1.1, look: R() }); } this.safeAt = { x: 0, z: 0 }; }
  // Is there a pillar between the eye and a place? The eye is high up, so a shadow is only so long.
  hidden(x = this.x, z = this.z) { const dx = x, dz = z - LOOKS, l = dx * dx + dz * dz; for (const p of this.posts) { const k = (p.x * dx + (p.z - LOOKS) * dz) / l; if (k <= 0 || k >= 1 || (1 - k) * Math.sqrt(l) > SHADE) continue; if (Math.hypot(p.x - dx * k, p.z - LOOKS - dz * k) < p.r - 0.5) return true; } return false; }
  // Where to go, and how near is enough: the whole door counts, from every side.
  get end() { return this.got ? { x: 0, z: DOOR, near: 14 } : { x: 0, z: SPARK, near: 8 }; }
  get way() { const q = this.end; return Math.max(0, Math.hypot(this.x - q.x, this.z - q.z) - q.near); }
  // The direction of the light, and half of its width, as angles from the eye.
  get gaze() { const d = Math.max(16, this.z - LOOKS); return { a: Math.atan2(this.g, d), w: Math.atan2(this.set.wide, d) }; }
  get lit() { const { a, w } = this.gaze; return Math.abs(Math.atan2(this.x, Math.max(1, this.z - LOOKS)) - a) < w; }
  move(dt) {
    const k = this.stick, run = k.boost && this.tank > 0 && Math.hypot(k.x, k.y) > 0.2, v = run ? RUN : STEP; this.run = run; this.tank = clamp(this.tank + (run ? -dt / 2.2 : dt / 5), 0, 1);
    // The joystick only walks: ahead is where the pilot looks, left and right are steps to the side. Only a finger on the window turns the view (yaw, see main.js).
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), m1 = Math.max(1, Math.hypot(this.turn, this.nose)), ahead = this.nose / m1 * v, aside = this.turn / m1 * v, go = Math.hypot(ahead, aside); this.vel = { x: s * ahead + c * aside, y: 0, z: -c * ahead + s * aside }; this.x = clamp(this.x + this.vel.x * dt, -HALL, HALL); this.z = clamp(this.z + this.vel.z * dt, SPARK - 5, 8); for (const p of this.posts) { const x = this.x - p.x, z = this.z - p.z, d = Math.hypot(x, z), m = p.r + 2; if (d < m) { this.x = p.x + x / d * m; this.z = p.z + z / d * m; } }
    const step = go * dt; this.bob += step; if (Math.floor(this.bob / 4.5) !== Math.floor((this.bob - step) / 4.5)) this.event('step', run); this.y = 5 + Math.sin(this.bob * 1.4) * 0.16; this.pitch = 0.02; this.roll = -this.turn * 0.03;
    // It hears running, and then looks there. Otherwise it looks here and there.
    this.noise = clamp(this.noise + (run ? dt * this.set.ears : -dt * 0.7), 0, 1); if (this.noise >= 1 && !this.heard) { this.heard = 1.8; this.noise = 0; this.event('heard'); } const fast = this.set.quick * (this.got ? 1.3 : 1) * (this.heard ? 2.2 : 1); if (this.heard) { this.heard = Math.max(0, this.heard - dt); this.goalX = this.x; }
    const d = this.goalX - this.g; if (Math.abs(d) < 1.5) { if ((this.hold -= dt) <= 0) { this.goalX = this.rnd() < this.set.keen ? clamp(this.x + (this.rnd() - 0.5) * 20, -HALL, HALL) : (this.rnd() - 0.5) * 2 * HALL; this.hold = 0.2 + this.rnd() * 0.7; } } else this.g += Math.sign(d) * Math.min(Math.abs(d), fast * dt);
    const cover = this.cover = this.hidden(), bad = this.lit && !cover && !this.safe; this.seen = clamp(this.seen + (bad ? dt / this.set.sharp : -dt * 0.8), 0, 1); if (bad && !this.wasBad) this.event('light'); this.wasBad = bad; if (cover && this.seen < 0.2) this.safeAt = { x: this.x, z: this.z };
    // Whoever stays in one place gets overgrown.
    if (Math.hypot(this.x - this.stood.x, this.z - this.stood.z) > 8) { this.stood = { x: this.x, z: this.z }; this.stay = 0; } else this.stay += dt; const grown = this.stay > MOSSY;
    if (this.seen >= 1 || grown) { this.seen = this.stay = 0; this.safe = 0; this.lose(grown ? 'The moss got you' : 'It saw you'); if (this.over) return; Object.assign(this, this.safeAt); this.safe = 2.5; this.g = this.x > 0 ? -HALL : HALL; this.goalX = this.g; this.hold = 0.5; return; }
    if (!this.way) { if (this.got) return this.win(); this.got = true; this.safeAt = { x: this.x, z: this.z }; this.safe = 2; this.g = this.goalX = this.x > 0 ? -HALL : HALL; this.event('spark'); }
  }
  done() { const far = -SPARK, k = clamp(this.got ? 1 - -this.z / far : -this.z / far, 0, 1); return (this.got ? 0.5 : 0) + k * 0.5; }
  hud() { return [String(Math.ceil(this.way)), this.got ? 'to the door' : 'to the spark']; }
}
