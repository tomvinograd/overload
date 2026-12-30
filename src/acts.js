// Six parts of the second story, each with its own way to play, all flown from the inside of the ship. Rules only; the pictures are in scenes3.js.
// They have the same outside as a Flight: stick { x, y, boost }, f, r, u, lives, hud()... x, y, z is where the pilot is (forward is -z).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
class Ride {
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

// ---- 1. The slingshot: aim with the nose, hold Pull, let go. Every planet pulls at the ship. ----
// planet: [x, y, z, r, pull, look, [how far it circles, how fast]]. The ship starts at 0, 0, 0; the way goes to -z.
export const SPACE = [
  { name: 'The Moon', goal: [120, 24, -370], planets: [[62, 4, -185, 38, 108000, 'moon']] },
  { name: 'Mars', goal: [-10, 40, -410], planets: [[0, 16, -205, 44, 144000, 'mars'], [0, 16, -205, 11, 12000, 'moon', [86, 0.5]]] },
  { name: 'Jupiter', goal: [20, -46, -400], planets: [[52, -12, -190, 52, 204000, 'jupiter'], [186, 30, -300, 22, 60000, 'moon'], [-90, -40, -255, 24, 60000, 'ice']] },
  { name: 'Saturn', goal: [-24, 60, -440], planets: [[-42, 6, -150, 32, 96000, 'ice'], [-120, 40, -300, 42, 144000, 'saturn'], [46, 44, -318, 20, 50000, 'moon']] },
];
const SLOW = 56, FAST = 126, RIM = 33;
export class Sling extends Ride {
  constructor(set, ...a) { super('sling', set, ...a); this.lives = 0; this.at = 0; this.power = 0; this.tank = 0; this.ready(); }
  ready(keep) { this.b = SPACE[this.at]; if (!keep) { this.throws = this.set.throws; this.ghost = null; } this.fly = false; this.wait = this.hold = this.power = 0; this.x = this.y = this.z = 0; this.vel = { x: 0, y: 0, z: 0 }; const g = this.b.goal, l = keep && this.last; this.yaw = l ? l.yaw : Math.atan2(g[0], -g[2]); this.pitch = l ? l.pitch : Math.atan2(g[1], -g[2]); this.trail = []; this.face(); }
  planets(t = this.t) { return this.b.planets.map(([x, y, z, r, m, look, o]) => o ? { x: x + Math.cos(t * o[1]) * o[0], y, z: z + Math.sin(t * o[1]) * o[0], r, m, look } : { x, y, z, r, m, look }); }
  get door() { const [x, y, z] = this.b.goal; return { x, y, z, r: RIM * this.set.room }; }
  // Moves something for a moment. Gives '' while it flies, or how it ended.
  go(q, dt, t, x = 0, y = 0) {
    for (const p of this.planets(t)) { const a = p.x - q.x, b = p.y - q.y, c = p.z - q.z, d = Math.hypot(a, b, c); if (d < p.r + 3) return 'crash'; const k = p.m / (d * d * d) * dt; q.vx += a * k; q.vy += b * k; q.vz += c * k; }
    if (x || y) { q.vx += (this.r.x * x + this.u.x * y) * dt; q.vy += (this.r.y * x + this.u.y * y) * dt; q.vz += (this.r.z * x + this.u.z * y) * dt; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const g = this.door; if (Math.hypot(g.x - q.x, g.y - q.y, g.z - q.z) < g.r) return 'goal'; return Math.hypot(q.x, q.y, q.z + 200) > 420 ? 'lost' : '';
  }
  start(yaw = this.yaw, pitch = this.pitch, power = this.power) { const v = SLOW + (FAST - SLOW) * power, c = Math.cos(pitch); return { x: 0, y: 0, z: 0, vx: Math.sin(yaw) * c * v, vy: Math.sin(pitch) * v, vz: -Math.cos(yaw) * c * v }; }
  path(yaw, pitch, power, time, t = this.t) { const q = this.start(yaw, pitch, power), l = []; let end = ''; for (let i = 0; i < time * 40 && !end; i++) { end = this.go(q, 1 / 40, t + i / 40); if (i % 4 === 0) l.push([q.x, q.y, q.z]); } return { l, end, x: q.x, y: q.y, z: q.z }; }
  move(dt) {
    const k = this.stick;
    if (this.wait) { if ((this.wait -= dt) > 0) return; this.wait = 0; if (this.next) { this.next = false; if (this.at === SPACE.length - 1) return this.win(); this.at++; this.ready(); } else if (!this.throws) this.fail(); else this.ready(true); return; }
    if (!this.fly) {
      const g = this.b.goal, y0 = Math.atan2(g[0], -g[2]); this.yaw = y0 + clamp(this.yaw - y0 + this.turn * 0.62 * dt, -1.3, 1.3); this.pitch = clamp(this.pitch + this.nose * 0.55 * dt, -1, 1); this.roll = -this.turn * 0.08;
      if (k.boost) { this.hold += dt; const q = this.hold / this.set.quick % 2; this.power = q < 1 ? q : 2 - q; this.tank = this.power; } else if (this.hold > 0.12) { const q = this.start(); this.last = { yaw: this.yaw, pitch: this.pitch, power: this.power }; this.x = this.y = this.z = 0; this.vel = { x: q.vx, y: q.vy, z: q.vz }; this.fly = true; this.throws--; this.hold = this.tank = 0; this.trail = []; this.event('throw'); } else { this.hold = 0; this.power = this.tank = 0; }
      return;
    }
    const v = this.vel, q = { x: this.x, y: this.y, z: this.z, vx: v.x, vy: v.y, vz: v.z }; let end = ''; for (let i = 0; i < 2 && !end; i++) end = this.go(q, dt / 2, this.t, k.x * 9, k.y * 9); Object.assign(this, { x: q.x, y: q.y, z: q.z }); Object.assign(v, { x: q.vx, y: q.vy, z: q.vz });
    const d = this.toward(Math.atan2(v.x, -v.z), Math.atan2(v.y, Math.hypot(v.x, v.z)), 1 - Math.exp(-dt * 5)); this.roll += (clamp(-d * 2.5, -0.5, 0.5) - this.roll) * Math.min(1, dt * 4); const l = this.trail.at(-1); if (!l || Math.hypot(l[0] - q.x, l[1] - q.y, l[2] - q.z) > 7) this.trail.push([q.x, q.y, q.z]);
    if (!end) return; this.ghost = this.trail; this.wait = 1; this.next = end === 'goal'; if (end === 'crash') this.vel = { x: 0, y: 0, z: 0 }; this.event(end, this.b.name);
  }
  done() { return this.arrived ? 1 : (this.at + (this.next ? 1 : 0)) / SPACE.length; }
  hud() { return [String(this.throws), this.throws === 1 ? 'throw left' : 'throws left']; }
}

// ---- 2. The mirrors: they hang around the pilot. Look at one and turn it, until the light is on every lock. ----
// / and \ are mirrors, < and > are prisms (the light goes on, and also turns, like / and \). o: a lock to light. #: stone. row: where the light comes in, from the left.
export const BOARDS = [
  { row: 3, map: ['...o/.', '......', '.\\.\\..', '.\\....', '#.....', '....#.', '......', '...#..'] },
  { row: 4, map: ['\\o./#.', '..#...', '../.o/', '..#..#', '...\\//', '>o..#.', '>..../', '......'] },
  { row: 3, map: ['o.....', '...###', '/..../', '.././.', '....#.', '..>./.', '#\\\\...', './..o/'] },
  { row: 4, map: ['/...##', '......', 'o\\/...', '/\\.\\..', '..../.', '../.\\.', '..###.', '.../..'] },
];
export function trace(map, row) {
  const lines = [], hit = new Set(), used = new Set(), seen = new Set(), q = [[-1, row, 1, 0]];
  while (q.length) {
    let [x, y, dx, dy] = q.pop(); const l = [[x, y]]; for (;;) {
      x += dx; y += dy; const c = map[y]?.[x], id = x + ',' + y; if (c === undefined || c === '#') { l.push([x - dx * 0.5, y - dy * 0.5]); break; } const k = [id, dx, dy].join(); if (seen.has(k)) { l.push([x, y]); break; } seen.add(k); l.push([x, y]); if (c === 'o') hit.add(id);
      if ('/\\<>'.includes(c)) { used.add(id); if (c === '<' || c === '>') q.push([x, y, dx, dy]); [dx, dy] = c === '\\' || c === '>' ? [dy, dx] : [-dy, -dx]; }
    } lines.push(l);
  } return { lines, hit, used };
}
const FLIP = { '/': '\\', '\\': '/', '<': '>', '>': '<' };
export const ROUND = 55, CELL = 11;     // how far away the mirrors hang, and how far from each other
export const place = (x, y, r = ROUND) => { const a = (x - 2.5) * CELL / ROUND; return { x: Math.sin(a) * r, y: (3.5 - y) * CELL * r / ROUND, z: -Math.cos(a) * r, a }; };
export class Beam extends Ride {
  constructor(set, ...a) { super('beam', set, ...a); this.at = -1; this.back = { x: 0, y: 30, z: -480 }; this.board(); this.yaw = -0.3; }
  board() { const b = BOARDS[++this.at]; this.row = b.row; this.map = b.map.map(l => [...l]); this.list = []; this.map.forEach((r, y) => r.forEach((c, x) => { if (FLIP[c]) this.list.push([x, y]); })); this.locks = this.map.flat().filter(c => c === 'o').length; this.idle = 0; this.hint = ''; this.turned = {}; this.wait = 0; this.out = false; this.light(); this.turns = this.missing().length + this.set.spare; }
  light() { this.beam = trace(this.map, this.row); }
  // The mirror in the middle of the window.
  get aim() { let best = null, d = 0.13; for (const [x, y] of this.list) { const p = place(x, y), k = Math.hypot(p.a - this.yaw, Math.atan2(p.y, ROUND) - this.pitch); if (k < d) { d = k; best = [x, y]; } } return best; }
  flip(x, y) {
    const c = this.map[y][x], id = x + ',' + y; this.map[y][x] = FLIP[c]; this.turned[id] = this.t; const was = this.beam.hit.size; if (this.hint === id) { this.hint = ''; this.idle = this.set.help * 0.7; } this.light(); this.event('turn', this.beam.hit.size > was); if (this.beam.hit.size === this.locks) { this.wait = 1.8; this.hint = ''; this.event('board', this.at); } else if (!--this.turns) { this.wait = 1; this.out = true; }
  }
  // The turns that are still missing, on the shortest way to light everything.
  missing() { const l = this.list; let best = null; for (let b = 0; b < 1 << l.length; b++) { const n = l.filter((_, i) => b >> i & 1); if (best && n.length >= best.length) continue; const m = this.map.map(r => [...r]); for (const [x, y] of n) m[y][x] = FLIP[m[y][x]]; if (trace(m, this.row).hit.size === this.locks) best = n; } return best; }
  move(dt) {
    const k = this.stick; this.yaw = clamp(this.yaw + this.turn * 0.95 * dt, -0.75, 0.75); this.pitch = clamp(this.pitch + this.nose * 0.9 * dt, -0.72, 0.72); this.roll = -this.turn * 0.06;
    // Without a hand on the stick the nose settles on the mirror it looks at.
    const a = this.aim; if (a && Math.hypot(k.x, k.y) < 0.15) { const p = place(...a), q = Math.min(1, dt * 4); this.yaw += (p.a - this.yaw) * q; this.pitch += (Math.atan2(p.y, ROUND) - this.pitch) * q; }
    if (this.wait) { if ((this.wait -= dt) <= 0) { this.wait = 0; if (this.out) { this.safe = 0; this.lose('No turns left'); if (!this.over) { this.at--; this.board(); } } else if (this.at === BOARDS.length - 1) this.win(); else this.board(); } return; }
    if (k.boost && !this.was && a) this.flip(...a); this.was = k.boost; this.idle += dt; if (this.idle > this.set.help && !this.hint) this.hint = this.missing()?.[0]?.join() || '';
  }
  done() { return (this.at + ((this.wait && !this.out) || this.arrived ? 1 : 0)) / BOARDS.length; }
  hud() { return [String(this.turns), this.turns === 1 ? 'turn left' : 'turns left']; }
}

// ---- 3. The rope: hold it to swing under the next stone, let go to fly. ----
export class Rope extends Ride {
  constructor(set, ...a) {
    super('rope', set, ...a); this.space = { x: 0, y: 70, z: -999 }; const R = this.rnd; this.stones = []; this.tank = 1; let z = -40, y = 66, side = R() < 0.5 ? 1 : -1; for (let i = 0; z > -set.far - 90; i++) { side = -side; this.stones.push({ x: i ? side * (3 + R() * 11) : 0, y, z, r: 3.6 + R() * 2, look: i % 3, i }); z -= set.gap * (0.88 + R() * 0.24); y = clamp(y + (R() - 0.5) * 20, 58, 78); }
    // Burning stones hang low, where a swing goes through.
    this.hot = []; for (let i = 3; i < this.stones.length - 1; i += R() < set.calm ? 2 : 1) { const a = this.stones[i], b = this.stones[i + 1], k = 0.3 + R() * 0.5; const x = a.x + (b.x - a.x) * k + (R() < 0.5 ? -1 : 1) * (2 + R() * 6); this.hot.push({ x, X: x, way: 4 + R() * 7, fast: 0.7 + R() * 0.7, from: R() * 6, y: 24 + R() * 26, z: a.z + (b.z - a.z) * k, r: 5 + R() * 2.5, look: i % 3 }); }
    this.hang(this.stones[0]);
  }
  hang(q) { this.last = q; this.hook = q; Object.assign(this, { x: q.x, y: q.y - 18, z: q.z + 31, L: 36, wait: true, ready: false, tank: 1 }); this.vel = { x: 0, y: 0, z: 0 }; this.yaw = 0; this.pitch = 0.2; }
  // The stone that the rope would take now: ahead and above.
  get aim() { let best = null, d = 1e9; for (const q of this.stones) { const x = q.x - this.x, y = q.y - this.y, z = this.z - q.z; if (z < 9 || y < 4 || Math.hypot(x, y, z) > 72) continue; const k = Math.hypot(z - 36, (y - 24) * 0.5, x * 0.5); if (k < d) { d = k; best = q; } } return best; }
  move(dt) {
    const k = this.stick, v = this.vel, hold = k.boost, to = Math.min(1, dt * 4);
    if (this.wait) { if (!hold) this.ready = true; if (!hold || !this.ready) return; this.wait = false; this.held = true; this.event('hook'); }
    // The rope holds only for a moment; it has to be let go and thrown again.
    this.tank = this.hook ? Math.max(0, this.tank - dt / this.set.grip) : 1; for (const o of this.hot) o.x = o.X + Math.sin(this.t * o.fast + o.from) * o.way; if (this.hook && !this.tank) { this.hook = null; this.event('snap'); }
    if (hold && !this.hook && !this.held) { const q = this.aim; if (q) { this.hook = this.last = q; this.L = Math.hypot(q.x - this.x, q.y - this.y, q.z - this.z); this.held = true; this.event('hook'); } } if (!hold) { if (this.hook) { this.event('free'); if (v.z < 0) { v.z *= 1.05; v.y = v.y * 1.05 + 4; } } this.hook = null; this.held = false; }
    v.y -= this.set.pull * dt; v.x += (k.x * 30 - v.x * 0.7) * dt; if (Math.abs(this.x) > 30) v.x -= Math.sign(this.x) * 60 * dt; this.x += v.x * dt; this.y += v.y * dt; this.z += v.z * dt; const q = this.hook;
    if (q) { this.L = Math.max(24, this.L - 5 * dt); const x = this.x - q.x, y = this.y - q.y, z = this.z - q.z, d = Math.hypot(x, y, z); if (d > this.L) { const a = x / d, b = y / d, c = z / d, n = v.x * a + v.y * b + v.z * c; this.x = q.x + a * this.L; this.y = q.y + b * this.L; this.z = q.z + c * this.L; if (n > 0) { v.x -= n * a; v.y -= n * b; v.z -= n * c; } } if (y < 0 && v.z > -46) v.z += (v.z <= 0 ? -9 : 9) * dt; }
    const s = Math.hypot(v.x, v.y, v.z); if (s > 72) for (const i of ['x', 'y', 'z']) v[i] *= 72 / s;
    this.toward(clamp(v.z < -8 ? Math.atan2(v.x, -v.z) * 0.7 : 0, -0.6, 0.6), clamp((q ? 0.2 : 0.28) + v.y * 0.006, -0.08, 0.46), to); this.roll += ((q ? clamp((q.x - this.x) * -0.02, -0.4, 0.4) : 0) - this.turn * 0.1 - this.roll) * to;
    this.warned.length = 0; for (const o of this.hot) { const d = Math.hypot(o.x - this.x, o.y - this.y, o.z - this.z), t = v.z < 0 ? (this.z - o.z) / -v.z : 9; o.warn = 0; if (d < o.r + 2.4) { if (this.lose('Into a hot stone') && !this.over) this.hang(this.last); return; } if (t > 0 && t < 1.3 && Math.hypot(o.x - this.x - v.x * t, o.y - this.y - v.y * t) < o.r + 7) { o.warn = t; this.warned.push(o); } }
    this.space.z = -this.set.far - 260 - this.z; this.space.y = 90 - this.y; if (this.y < 4) { this.safe = 0; this.lose('Into the ash'); if (!this.over) this.hang(this.last); return; } if (-this.z >= this.set.far) this.win();
  }
  done() { return clamp(-this.z / this.set.far, 0, 1); }
  hud() { return [String(Math.max(0, Math.ceil((this.set.far + this.z) / 10) * 10)), 'to go']; }
}

// ---- 4. The landing: Engine pushes up, the stick pushes to the sides. Softly onto the rocks, between giant waves that come from ahead. ----
// A rock counts only when the ship was on it and then got away, higher than the waves (from the last one: up to space). Hit before that, the same rock has to be landed on again. got: was on the rock, not away yet.
export const PADS = [{ x: -14, y: 9, z: -96, w: 10.5 }, { x: 34, y: 14, z: -196, w: 9 }], UP = 150, WAVE = 30, FROM = -470;
export class Land extends Ride {
  constructor(set, ...a) { super('land', set, ...a); this.back = { x: 190, y: 190, z: -640 }; this.at = 0; this.tank = 1; this.years = 0; this.from = this.rnd() * set.every; this.start(); }
  start() { const p = PADS[this.at]; this.x = p ? p.x * 0.3 : 0; this.y = 112; this.z = (p?.z ?? -196) + 88; this.vel = { x: 0, y: -4, z: 0 }; this.down = this.got = false; this.tank = Math.max(this.tank, 0.75); this.stay = 0; this.yaw = p ? Math.atan2(p.x - this.x, this.z - p.z) : 0; this.pitch = -0.6; this.face(); }
  // The waves come from far ahead (-z) toward the pilot. crest: where the next top is, for a place.
  crests(t = this.t) { const s = this.set.every * WAVE, a = FROM + (t + this.from) * WAVE % s; return [a - s, a, a + s, a + 2 * s]; }
  water(z, t = this.t) { let h = 1; for (const c of this.crests(t)) { const d = z - c; h += this.set.high * Math.exp(-((d / (d > 0 ? 16 : 34)) ** 2)); } return h; }
  // Seconds until a wave reaches a place.
  until(z) { let best = 99; for (const c of this.crests()) { const d = z - 28 - c; if (d > 0) best = Math.min(best, d / WAVE); } return best; }
  get pad() { return PADS[this.at]; }
  get last() { return this.at === PADS.length - 1; }
  get clear() { return this.last ? UP : this.set.high + 12; }
  // The wind: it swings from side to side.
  get wind() { return this.set.wind * (Math.sin(this.t * 0.45) + 0.5 * Math.sin(this.t * 1.13 + 1)); }
  move(dt) {
    const k = this.stick, v = this.vel, p = this.pad; this.years += dt * this.set.rate; this.burn = k.boost && this.tank > 0; if (this.burn && !(this.tank = Math.max(0, this.tank - dt / this.set.fuel))) this.event('empty');
    // The nose turns to the rock by itself, and looks down at it.
    const l = p || PADS.at(-1), dx = l.x - this.x, dz = this.z - l.z, far = Math.hypot(dx, dz); this.toward(far > 15 && !this.down && !this.got ? Math.atan2(dx, dz) : this.yaw, this.down || this.got ? 0.22 : -clamp(Math.atan2(this.y - l.y, far + 4) * 0.86, 0.1, 1.02), Math.min(1, dt * 2)); this.roll = -this.turn * 0.12;
    if (this.down) { this.stay += dt; this.tank = Math.min(1, this.tank + dt * 0.5); if (this.stay > 0.7 && !this.got) { this.got = true; this.event('pick', this.at); } if (this.burn && this.got) { this.down = false; v.y = 5; this.y += 0.8; } if (this.water(this.z) > this.y) this.crash('The wave'); return; }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), P = this.set.side; v.x += ((c * k.x + s * k.y) * P + this.wind) * dt; v.z += (s * k.x - c * k.y) * P * dt; v.y += (this.burn ? this.set.push : 0) * dt - this.set.pull * dt; const e = Math.exp(-0.45 * dt); v.x *= e; v.z *= e; v.y *= Math.exp(-0.2 * dt);
    this.x = clamp(this.x + v.x * dt, -90, 110); this.z = clamp(this.z + v.z * dt, -290, 60); const was = this.y; this.y += v.y * dt; if (this.got && this.y >= this.clear) { if (this.last) return this.win(); this.at++; this.got = false; this.event('away'); return; } if (this.y > UP) { this.y = UP; v.y = Math.min(0, v.y); }
    for (const q of PADS) { const d = Math.hypot(this.x - q.x, this.z - q.z); if (d > q.w || this.y > q.y + 3) continue; if (was < q.y) return this.crash('Into the rock'); if (Math.hypot(v.x, v.y, v.z) > this.set.soft) return this.crash('Too fast'); this.y = q.y + 3; if (q !== p || this.got) { v.y = Math.max(0, v.y); v.x *= 0.9; v.z *= 0.9; continue; } this.vel = { x: 0, y: 0, z: 0 }; this.down = true; this.stay = 0; this.got = false; this.event('down'); return; }
    if (this.water(this.z) > this.y - 1.5) this.crash(this.water(this.z) > 12 ? 'The wave' : 'Into the water');
  }
  crash(why) { this.safe = 0; this.lose(this.got ? why + '! The same rock again' : why); if (!this.over) this.start(); }
  get fast() { return Math.hypot(this.vel.x, this.vel.y, this.vel.z) > this.set.soft; }
  // Where the ship comes down if nothing changes much: a mark on the ground.
  get touch() { const v = this.vel, h = Math.max(0, this.y - (this.pad?.y ?? 0) - 3), t = Math.min(1.6, h / Math.max(4, -v.y)); return { x: this.x + v.x * t, z: this.z + v.z * t }; }
  done() { return clamp((this.at + (this.got ? 0.5 + 0.45 * soft(20, this.clear, this.y) : 0)) / PADS.length, 0, 1); }
  hud() { return ['+' + Math.round(this.years), 'years at home']; }
}

// ---- 5. The long tail: around the dark star. The moss follows the ship in a line, and the ring of fire feeds it. ----
export const HOLE = 17, FEED = 62, OUT = 195, FLAT = 32, HIGH = 24, GAP = 5;
export class Tail extends Ride {
  constructor(set, ...a) { super('tail', set, ...a); Object.assign(this, { z: 150, y: 28, tank: 1, way: [], tail: 0, fed: 0, eaten: [], loose: [], stones: [], rockIn: 4, eatIn: 0, marks: true, safe: 2 }); for (let i = 0; i < 9; i++) this.grow(); }
  grow() { for (let i = 0; i < 40; i++) { const a = this.rnd() * 6.283, d = 84 + this.rnd() * 86, x = Math.cos(a) * d, z = Math.sin(a) * d; if (this.loose.every(q => Math.hypot(q.x - x, q.z - z) > 34) && Math.hypot(x - this.x, z - this.z) > 30) { this.loose.push({ x, y: HIGH + (this.rnd() - 0.5) * 24, z, n: 3, t: this.t }); return; } } }
  piece(i) { return this.way[Math.max(0, this.way.length - 1 - (i + 2) * 3)] || [this.x, this.y, this.z]; }
  move(dt) {
    const k = this.stick, v = this.vel, fast = k.boost && this.tank > 0; this.tank = clamp(this.tank + (fast ? -dt / 2.2 : dt / 7), 0, 1); this.now = (this.now ?? this.set.speed) + (this.set.speed * (fast ? 1.55 : 1) - (this.now ?? this.set.speed)) * Math.min(1, dt * 4); this.boosting = fast;
    this.yaw += this.turn * 1.75 * dt; this.pitch += (clamp(this.nose * 0.6, -0.6, 0.6) - this.pitch) * Math.min(1, dt * 4); this.roll = -this.turn * 0.42; const r = Math.hypot(this.x, this.z) || 1;
    // Out at the edge the nose is turned back to the light.
    if (r > OUT) this.yaw += clamp(turn(this.yaw, Math.atan2(-this.x, this.z)), -1, 1) * 2.4 * dt * clamp((r - OUT) / 20, 0, 1); this.face(); const pull = Math.min(22, 6500 / (r * r)); Object.assign(v, { x: this.f.x * this.now - this.x / r * pull, y: this.f.y * this.now, z: this.f.z * this.now - this.z / r * pull }); if ((this.y > HIGH + 22 && v.y > 0) || (this.y < 4 && v.y < 0)) v.y = 0; this.x += v.x * dt; this.y += v.y * dt; this.z += v.z * dt;
    const p = this.way.at(-1); if (!p || Math.hypot(p[0] - this.x, p[1] - this.y, p[2] - this.z) > GAP / 3) { this.way.push([this.x, this.y, this.z]); if (this.way.length > 600) this.way.shift(); }
    if (r < HOLE + 4) { this.safe = 0; if (this.lose('Too close to the dark star') && !this.over) { this.scatter(0); this.x = 0; this.y = 28; this.z = 150; this.yaw = this.pitch = 0; this.way = []; } return; }
    for (const q of [...this.loose]) if (Math.hypot(q.x - this.x, q.y - this.y, q.z - this.z) < 13) { this.loose.splice(this.loose.indexOf(q), 1); this.tail += q.n; this.event('take', { x: q.x - this.x, y: q.y - this.y, z: q.z - this.z }); } if (this.loose.length < 8) this.grow();
    // The pieces that go through the ring of fire eat, and stay there.
    if ((this.eatIn -= dt) <= 0) for (let i = 0; i < this.tail; i++) { const [a, b, c] = this.piece(i); if (Math.hypot(a, c) < FEED && Math.abs(b) < FLAT) { this.tail--; this.fed++; this.eatIn = 0.09; this.eaten.push({ x: a, y: b, z: c, t: this.t }); this.event('eat', { x: a - this.x, y: b - this.y, z: c - this.z }); if (this.fed >= this.set.need) return this.win(); break; } }
    if ((this.rockIn -= dt) <= 0 && this.stones.length < 12) { const a = this.rnd() * 6.283, b = a + Math.PI + (this.rnd() - 0.5) * 1.4, s = 24 + this.rnd() * 22; this.stones.push({ X: Math.cos(a) * 260, Y: HIGH + (this.rnd() - 0.5) * 22, Z: Math.sin(a) * 260, vx: Math.cos(b) * s, vz: Math.sin(b) * s, r: 6 + this.rnd() * 6, look: Math.floor(this.rnd() * 3), tone: this.rnd(), spin: 0.3 + this.rnd(), warn: 0 }); this.rockIn = this.set.rocks * (0.7 + this.rnd() * 0.6); }
    this.warned.length = 0; for (const q of [...this.stones]) {
      q.X += q.vx * dt; q.Z += q.vz * dt; if (Math.hypot(q.X, q.Z) > 275 || Math.hypot(q.X, q.Z) < HOLE) { this.stones.splice(this.stones.indexOf(q), 1); continue; } q.x = q.X - this.x; q.y = q.Y - this.y; q.z = q.Z - this.z; if (Math.hypot(q.x, q.y, q.z) < q.r + 2 && this.lose('Into a stone')) { this.stones.splice(this.stones.indexOf(q), 1); if (this.over) return; continue; }
      const a = q.vx - v.x, b = -v.y, c = q.vz - v.z, t = -(q.x * a + q.y * b + q.z * c) / (a * a + b * b + c * c); q.warn = t > 0 && t < 2 && Math.hypot(q.x + a * t, q.y + b * t, q.z + c * t) < q.r + 4 ? t : 0; if (q.warn) this.warned.push(q);
      if (!q.cut) for (let i = 0; i < this.tail; i++) { const [a, b, c] = this.piece(i); if (Math.hypot(q.X - a, q.Y - b, q.Z - c) < q.r + 1) { q.cut = true; this.event('cut', this.scatter(i)); break; } } }
  }
  // The pieces behind i let go, and wait where they are.
  scatter(i) { const n = this.tail - i; if (n <= 0) return 0; for (let j = i; j < this.tail; j += 3) { const [x, y, z] = this.piece(j); if (Math.hypot(x, z) > HOLE + 12) this.loose.push({ x, y, z, n: Math.min(3, this.tail - j), t: this.t }); } this.tail = i; return n; }
  done() { return Math.min(1, this.fed / this.set.need); }
  hud() { return [`${this.fed}/${this.set.need}`, 'fed']; }
}

// ---- 6. The song: colors fly out of the star, each has to be played when it reaches its ring in front of the window. ----
// Each letter is half a beat. 0 to 3: a color. A: 0 and 2. B: 1 and 3. C: 0 and 3. A dot is quiet.
export const SONG = ['0...1...2...1...', '0...1...2...3...', '0.1.2...3.2.1...', '0.1.2...1.2.3...', 'A...1.2.B...2.1.', '0.1.2.3.C...C...', '3.2.1.2.3.2.1...', '0.0.2.2.1.1.3...', 'A..1..2.B..2..1.', '0.12..3.0.12..3.', '3.21..0.3.21..0.', 'A.1.B.2.A.1.C...', '0123..2.3210..1.', 'A.B.A.B.0.1.2.3.', '3.2.1.0.0.1.2.3.', 'A...B...C.......'].join('');
const CODE = { A: [0, 2], B: [1, 3], C: [0, 3] };
export class Song extends Ride {
  constructor(set, ...a) { super('song', set, ...a); this.lives = 0; this.keys = 4; this.power = 0.6; this.row = 0; this.best = 0; this.lit = [-9, -9, -9, -9]; this.notes = []; [...SONG].forEach((c, i) => { if (c !== '.') for (const n of CODE[c] || [+c]) this.notes.push({ n, at: 3 + i * set.beat / 2, hit: 0, gone: false }); }); this.end = 3 + SONG.length * set.beat / 2 - set.beat * 2.5; this.beatNo = 0; }
  // A color is touched.
  play(n) {
    if (this.over) return; this.lit[n] = this.t; const q = this.notes.find(q => q.n === n && !q.hit && !q.gone && Math.abs(q.at - this.t) < this.set.room); if (!q) { const soon = this.notes.some(q => !q.hit && !q.gone && Math.abs(q.at - this.t) < 1.2); if (soon) { this.row = 0; this.power = Math.max(0.02, this.power - 0.03); } this.event('wrong', n); return; }
    q.hit = this.t; const good = Math.abs(q.at - this.t) < this.set.room * 0.45; this.row++; this.best = Math.max(this.best, this.row); this.power = Math.min(1, this.power + (good ? 0.03 : 0.018)); this.event('note', { n, good });
  }
  move() {
    this.yaw = Math.sin(this.t * 0.3) * 0.03; this.pitch = 0.02 + Math.sin(this.t * 0.41) * 0.015; this.roll = Math.sin(this.t * 0.37) * 0.03; if (this.t > 3 + this.beatNo * this.set.beat - 0.001) { this.event('beat', this.beatNo); this.beatNo++; }
    for (const q of this.notes) if (!q.hit && !q.gone && this.t > q.at + this.set.room) { q.gone = true; this.row = 0; this.power -= this.set.cost; this.event('late', q.n); if (this.power <= 0) { this.power = 0; this.fail(); return; } }
    if (this.t > this.end) this.win();
  }
  done() { return clamp((this.t - 3) / (this.end - 3), 0, 1); }
  hud() { return [Math.round(this.done() * 100) + '%', 'of the song']; }
}
export const ACTS = { sling: Sling, beam: Beam, rope: Rope, land: Land, tail: Tail, song: Song };
