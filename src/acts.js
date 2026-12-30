// The new parts of the second story, each with its own way to play. Rules only; the pictures are in stage.js.
// Every one has: tick(dt), hand (where the finger is, in the units of its world), press(x, y), lift(), keys { x, y, go }, hud(), done(), lives, over, arrived.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
class Act {
  constructor(set, event = () => {}, rnd = Math.random) { Object.assign(this, { set, event, rnd, t: 0, lives: 3, safe: 0, over: false, arrived: false, hand: { x: 0, y: 0, on: false }, keys: { x: 0, y: 0, go: false } }); }
  press(x, y) { this.hand = { x, y, on: true }; } move(x, y) { this.hand.x = x; this.hand.y = y; } lift() { this.hand.on = false; }
  tick(dt) { for (let left = Math.min(dt, 0.25); left > 1e-6 && !this.over; left -= 1 / 120) { const d = Math.min(left, 1 / 120); this.t += d; this.safe = Math.max(0, this.safe - d); this.step(d); } }
  lose(why) { if (this.safe || this.over) return false; this.lives--; this.safe = 1.6; this.event('hurt', why); if (!this.lives) { this.over = true; this.event('dead'); } return true; }
  win() { this.over = this.arrived = true; this.event('arrived'); }
}

// ---- 1. The slingshot: pull the ship back and let go. Every planet pulls at it. The world is 100 wide and 170 long; the way goes from the bottom to the top. ----
// planet: [x, y, r, pull, look, [how far it circles, how fast]]
export const SPACE = [
  { name: 'The Moon', ship: [24, 148], goal: [78, 26, 9], planets: [[50, 88, 11, 9000, 'moon']] },
  { name: 'Mars', ship: [50, 152], goal: [50, 20, 9], planets: [[50, 84, 13, 12000, 'mars'], [50, 84, 3.5, 900, 'moon', [27, 0.7]]] },
  { name: 'Jupiter', ship: [16, 150], goal: [20, 24, 9], planets: [[34, 88, 16, 17000, 'jupiter'], [82, 48, 7, 5000, 'moon'], [80, 124, 6, 4000, 'ice']] },
  { name: 'Saturn', ship: [84, 152], goal: [82, 18, 9], planets: [[70, 104, 10, 8000, 'ice'], [28, 62, 13, 12000, 'saturn'], [66, 48, 4, 1500, 'moon', [0, 0]]] },
];
export class Sling extends Act {
  constructor(...a) { super(...a); this.kind = 'sling'; this.at = 0; this.fly = null; this.pull = null; this.trail = []; this.set2(); }
  set2() { this.b = SPACE[this.at]; this.throws = this.set.throws; this.fly = null; this.wait = 0; }
  planets(t = this.t) { return this.b.planets.map(([x, y, r, m, look, o]) => o ? { x: x + Math.cos(t * o[1]) * o[0], y: y + Math.sin(t * o[1]) * o[0], r, m, look } : { x, y, r, m, look }); }
  goal() { const [x, y, r] = this.b.goal; return { x, y, r: r * this.set.room }; }
  aim() { const p = this.pull; if (!p) return null; const x = (p.x - this.hand.x) * 1.5, y = (p.y - this.hand.y) * 1.5, l = Math.hypot(x, y); if (l < 9) return null; const k = Math.min(1, 62 / l); return { x: x * k, y: y * k }; }
  press(x, y) { super.press(x, y); if (!this.fly && !this.wait) this.pull = { x, y }; }
  lift() { const v = this.aim(); super.lift(); this.pull = null; if (v && !this.fly && !this.wait && !this.over) { const [x, y] = this.b.ship; this.fly = { x, y, vx: v.x, vy: v.y, t: 0 }; this.throws--; this.trail = []; this.event('throw'); } }
  // Moves a ship for a moment. Gives '' while it flies, or how it ended.
  go(q, dt, t) {
    for (const p of this.planets(t)) { const x = p.x - q.x, y = p.y - q.y, d = Math.hypot(x, y); if (d < p.r + 1.3) return 'crash'; const a = p.m / (d * d) / d; q.vx += x * a * dt; q.vy += y * a * dt; }
    q.x += q.vx * dt; q.y += q.vy * dt; q.t += dt; const g = this.goal(); if (Math.hypot(g.x - q.x, g.y - q.y) < g.r) return 'goal'; return q.x < -30 || q.x > 130 || q.y < -30 || q.y > 200 || q.t > 12 ? 'lost' : '';
  }
  path(v, time, t = this.t) { const [x, y] = this.b.ship, q = { x, y, vx: v.x, vy: v.y, t: 0 }, l = []; let end = ''; for (let i = 0; i < time * 60 && !end; i++) { end = this.go(q, 1 / 60, t + q.t); if (i % 4 === 0) l.push([q.x, q.y]); } return { l, end }; }
  step(dt) {
    if (this.wait) { if ((this.wait -= dt) <= 0) { this.wait = 0; if (this.next) { this.next = false; if (++this.at >= SPACE.length) { this.at--; this.win(); } else this.set2(); } else { this.fly = null; if (!this.throws) { this.over = true; this.event('dead'); } } } return; }
    const q = this.fly; if (!q) return; if (!this.trail.length || Math.hypot(this.trail.at(-1)[0] - q.x, this.trail.at(-1)[1] - q.y) > 1.5) this.trail.push([q.x, q.y]);
    const end = this.go(q, dt, this.t); if (!end) return; q.end = end; this.wait = end === 'goal' ? 1.1 : 0.8; this.next = end === 'goal'; this.event(end);
  }
  done() { return this.arrived ? 1 : (this.at + (this.next ? 1 : 0)) / SPACE.length; }
  hud() { return [String(this.throws), this.throws === 1 ? 'throw left' : 'throws left']; }
}

// ---- 2. The mirrors: a beam of light, and mirrors that turn when they are touched. ----
// / and \ are mirrors, < and > are prisms (the light goes on, and also turns, like / and \). o: a lock to light. #: stone. row: where the light comes in, from the left.
export const BOARDS = [
  { row: 3, map: ['...o/.', '......', '.\\.\\..', '.\\....', '#.....', '....#.', '......', '...#..'] },
  { row: 4, map: ['.#/...', '.#....', '...#.#', '#.....', '..../.', '.\\.../', './..\\o', '.....o'] },
  { row: 4, map: ['......', '#..<..', '....#.', '\\o/.#.', '\\..o..', '#./\\..', '#.....', '../...'] },
  { row: 3, map: ['..\\.o/', '...\\.\\', '.#o..#', '/.....', '<.\\/o.', '.../.#', '.##...', '....#.'] },
];
export function trace(map, row) {
  const lines = [], hit = new Set(), used = new Set(), seen = new Set(), q = [[-1, row, 1, 0]];
  while (q.length) {
    let [x, y, dx, dy] = q.pop(); const l = [[x, y]]; for (;;) {
      x += dx; y += dy; const c = map[y]?.[x], id = x + ',' + y; if (c === undefined || c === '#') { l.push([x - dx * 0.5, y - dy * 0.5]); break; } const k = [id, dx, dy].join(); if (seen.has(k)) { l.push([x, y]); break; } seen.add(k); if (c === 'o') hit.add(id);
      if ('/\\<>'.includes(c)) { used.add(id); l.push([x, y]); if (c === '<' || c === '>') q.push([x, y, dx, dy]); [dx, dy] = c === '\\' || c === '>' ? [dy, dx] : [-dy, -dx]; }
    } lines.push(l);
  } return { lines, hit, used };
}
const FLIP = { '/': '\\', '\\': '/', '<': '>', '>': '<' };
export class Beam extends Act {
  constructor(...a) { super(...a); this.kind = 'beam'; this.lives = 0; this.at = -1; this.board(); }
  board() { const b = BOARDS[++this.at]; this.row = b.row; this.map = b.map.map(l => [...l]); this.locks = this.map.flat().filter(c => c === 'o').length; this.idle = 0; this.hint = ''; this.turned = {}; this.wait = 0; this.light(); }
  light() { this.beam = trace(this.map, this.row); }
  press(x, y) {
    super.press(x, y); if (this.wait || this.over) return; const i = Math.floor(x), j = Math.floor(y), c = this.map[j]?.[i]; if (!FLIP[c]) return;
    this.map[j][i] = FLIP[c]; this.turned[i + ',' + j] = this.t; const was = this.beam.hit.size; if (this.hint === i + ',' + j) { this.hint = ''; this.idle = 25; } this.light(); this.event('turn', this.beam.hit.size > was); if (this.beam.hit.size === this.locks) { this.wait = 1.3; this.hint = ''; this.event('board', this.at); }
  }
  // The turns that are still missing, on the shortest way to light everything.
  missing() { const l = []; this.map.forEach((r, y) => r.forEach((c, x) => { if (FLIP[c]) l.push([x, y]); })); let best = null; for (let b = 0; b < 1 << l.length; b++) { const n = l.filter((_, i) => b >> i & 1); if (best && n.length >= best.length) continue; const m = this.map.map(r => [...r]); for (const [x, y] of n) m[y][x] = FLIP[m[y][x]]; if (trace(m, this.row).hit.size === this.locks) best = n; } return best; }
  step(dt) { if (this.wait) { if ((this.wait -= dt) <= 0) { this.wait = 0; if (this.at === BOARDS.length - 1) this.win(); else this.board(); } return; } this.idle += dt; if (this.idle > this.set.help && !this.hint) { this.hint = this.missing()?.[0]?.join() || ''; } }
  done() { return (this.at + (this.wait || this.arrived ? 1 : 0)) / BOARDS.length; }
  hud() { return [`${this.beam.hit.size}/${this.locks}`, 'lights on']; }
}

// ---- 3. The rope: hold to hook the next stone and swing, let go to fly. y goes up. ----
export class Rope extends Act {
  constructor(...a) {
    super(...a); this.kind = 'rope'; const R = this.rnd; this.stones = []; let x = 16, y = 62; for (let i = 0; x < this.set.far + 60; i++) { this.stones.push({ x, y, r: 2.6 + R() * 1.8, look: Math.floor(R() * 1e6), i }); x += this.set.gap * (0.85 + R() * 0.3); y = clamp(y + (R() - 0.5) * 26, 48, 78); }
    // Burning stones hang low between them later on.
    this.hot = []; for (let i = 4; i < this.stones.length - 1; i += 2 + Math.floor(R() * 2)) { const a = this.stones[i], b = this.stones[i + 1]; this.hot.push({ x: (a.x + b.x) / 2, y: R() < 0.5 ? 14 + R() * 6 : 74 + R() * 8, r: 4 + R() * 1.6, look: Math.floor(R() * 1e6) }); }
    this.hang(this.stones[0]);
  }
  hang(q) { this.last = q; this.hook = q; this.L = 24; this.x = q.x - 17; this.y = q.y - 17; this.vx = this.vy = 0; this.wait = true; this.trail = []; }
  // The stone that the rope would take now: the nearest one to a place ahead and above.
  get aim() { let best = null, d = 1e9; for (const q of this.stones) { const l = Math.hypot(q.x - this.x, q.y - this.y); if (l > 46 || q.x < this.x + 3 || q.y < this.y) continue; const k = Math.hypot(q.x - this.x - 17, q.y - this.y - 19); if (k < d) { d = k; best = q; } } return best; }
  step(dt) {
    const hold = this.hand.on || this.keys.go; if (this.wait) { if (!hold) { this.ready = true; return; } if (!this.ready) return; this.wait = this.ready = false; }
    if (hold && !this.hook && !this.held) { const q = this.aim; if (q) { this.hook = q; this.last = q; this.L = Math.hypot(q.x - this.x, q.y - this.y); this.held = true; this.event('hook'); } } if (!hold) { if (this.hook) { this.event('free'); if (this.vx > 0) { this.vx *= 1.06; this.vy = this.vy * 1.06 + 3; } } this.hook = null; this.held = false; }
    this.vy -= this.set.pull * dt; this.x += this.vx * dt; this.y += this.vy * dt; const q = this.hook;
    if (q) { this.L = Math.max(15, this.L - 5 * dt); const x = this.x - q.x, y = this.y - q.y, d = Math.hypot(x, y); if (d > this.L) { const nx = x / d, ny = y / d, v = this.vx * nx + this.vy * ny; this.x = q.x + nx * this.L; this.y = q.y + ny * this.L; if (v > 0) { this.vx -= v * nx; this.vy -= v * ny; } } if (Math.abs(this.vx) < 30 && y < 0) this.vx += Math.sign(this.vx || 1) * 7 * dt; }
    const v = Math.hypot(this.vx, this.vy); if (v > 62) { this.vx *= 62 / v; this.vy *= 62 / v; } this.speed = v;
    if (!this.trail.length || Math.hypot(this.trail.at(-1)[0] - this.x, this.trail.at(-1)[1] - this.y) > 2) { this.trail.push([this.x, this.y]); if (this.trail.length > 26) this.trail.shift(); }
    for (const o of this.hot) if (Math.hypot(o.x - this.x, o.y - this.y) < o.r + 1.5) { if (this.lose('Into a hot stone') && !this.over) this.hang(this.last); return; }
    if (this.y < 0) { this.safe = 0; this.lose('Into the ash'); if (!this.over) this.hang(this.last); return; } if (this.x >= this.set.far) this.win();
  }
  done() { return clamp(this.x / this.set.far, 0, 1); }
  hud() { return [String(Math.max(0, Math.ceil((this.set.far - this.x) / 5) * 5)), 'to go']; }
}

// ---- 4. The landing: the engine pushes the ship toward the finger. Softly onto the rocks, between two giant waves. ----
export const PADS = [{ x: 24, y: 9, w: 11, name: 'First rock' }, { x: 78, y: 13, w: 11, name: 'Second rock' }];
const UP = 150, WIDE = 100;
export class Land extends Act {
  constructor(...a) { super(...a); this.kind = 'land'; this.at = 0; this.fuel = 1; this.years = 0; this.stay = 0; this.start(); }
  start() { this.x = 50; this.y = 118; this.vx = 0; this.vy = -4; this.down = false; this.fuel = Math.max(this.fuel, 0.7); this.stay = 0; }
  // The wave comes from the left. crest: where its top is.
  crest(t = this.t) { const s = this.set.every; return -70 + ((t + s * 0.35) % s) / s * 330; }
  sea(x, t = this.t) { const d = x - this.crest(t); return 2 + Math.sin(x * 0.16 + t * 1.3) * 0.8 + this.set.high * Math.exp(-((d / (d > 0 ? 13 : 30)) ** 2)); }
  // Seconds until the wave reaches a place.
  until(x) { const s = this.set.every, v = 330 / s, d = x - 24 - this.crest(); return d > 0 ? d / v : (d + 330) / v; }
  get pad() { return PADS[this.at]; }
  step(dt) {
    this.years += dt * this.set.rate; const h = this.hand, k = this.keys; let x = 0, y = 0; if (h.on) { x = h.x - this.x; y = h.y - this.y; } else if (k.x || k.y || k.go) { x = k.x; y = k.y || (k.go ? 1 : 0); } const l = Math.hypot(x, y); this.burn = l > (h.on ? 1.5 : 0.1) && this.fuel > 0;
    if (this.burn) { x /= l; y /= l; this.fuel = Math.max(0, this.fuel - dt / this.set.fuel); if (!this.fuel) this.event('empty'); this.ax = x; this.ay = y; }
    if (this.down) { const p = this.pad || PADS.at(-1); this.stay += dt; this.fuel = Math.min(1, this.fuel + dt * 0.5); if (this.stay > 1.1 && !this.got) { this.got = true; this.event('pick', this.at); this.at++; } if (this.burn && this.ay > 0.2 && this.got) { this.down = false; this.vy = 4; this.y += 0.6; } if (this.sea(this.x) > this.y) { this.crash('The wave'); } return; }
    this.vy -= this.set.pull * dt; if (this.burn) { this.vx += this.ax * this.set.push * dt; this.vy += this.ay * this.set.push * dt; } this.vx -= this.vx * 0.35 * dt; this.vy -= this.vy * 0.2 * dt; const was = this.y; this.x += this.vx * dt; this.y += this.vy * dt; if (this.x < 3 || this.x > WIDE - 3) { this.x = clamp(this.x, 3, WIDE - 3); this.vx *= -0.4; }
    if (this.y > UP) { if (this.at >= PADS.length) return this.win(); this.y = UP; this.vy = Math.min(0, this.vy); }
    for (const p of PADS) { if (Math.abs(this.x - p.x) > p.w || this.y > p.y + 3 || was < p.y - 1) { if (Math.abs(this.x - p.x) < p.w && this.y < p.y) return this.crash('Into the rock'); continue; } const v = Math.hypot(this.vx, this.vy); if (v > this.set.soft) return this.crash('Too fast'); if (p !== this.pad) { this.y = p.y + 3; this.vy = Math.max(0, this.vy); this.vx *= 0.9; continue; } this.y = p.y + 3; this.vx = this.vy = 0; this.down = true; this.stay = 0; this.got = false; this.event('down'); return; }
    if (this.sea(this.x) > this.y - 1) this.crash(this.sea(this.x) > 12 ? 'The wave' : 'Into the water');
  }
  crash(why) { this.safe = 0; this.lose(why); if (!this.over) this.start(); }
  get fast() { return Math.hypot(this.vx, this.vy) > this.set.soft; }
  done() { return clamp((this.at + (this.at > 1 ? soft(20, UP, this.y) : 0)) / 3, 0, 1); }
  hud() { return ['+' + Math.round(this.years), 'years at home']; }
}

// ---- 5. The long tail: seen from above. The ship flies toward the finger, the moss follows in a line, and the ring of fire feeds it. ----
export const HOLE = 8, FEED = 21;
export class Tail extends Act {
  constructor(...a) { super(...a); this.kind = 'tail'; Object.assign(this, { x: 0, y: 62, a: -Math.PI / 2, way: [], tail: 0, fed: 0, loose: [], rocks: [], rockIn: 3, eatIn: 0, size: [50, 80] }); for (let i = 0; i < 6; i++) this.grow(); }
  grow() { for (let i = 0; i < 40; i++) { const x = (this.rnd() * 2 - 1) * (this.size[0] - 7), y = (this.rnd() * 2 - 1) * (this.size[1] - 7); if (Math.hypot(x, y) > 34 && this.loose.every(q => Math.hypot(q.x - x, q.y - y) > 16)) { this.loose.push({ x, y, n: 3, t: this.t }); return; } } }
  piece(i) { const k = this.way.length - 1 - (i + 1) * 5; return this.way[Math.max(0, k)] || [this.x, this.y]; }
  step(dt) {
    const k = this.keys, h = this.hand, [W, H] = this.size, x = h.on ? h.x - this.x : k.x, y = h.on ? h.y - this.y : -k.y; if (Math.hypot(x, y) > (h.on ? 2 : 0.1)) { let d = Math.atan2(y, x) - this.a; d = Math.atan2(Math.sin(d), Math.cos(d)); this.a += clamp(d, -3.6 * dt, 3.6 * dt); }
    const r = Math.hypot(this.x, this.y) || 1, pull = 500 / Math.max(120, r * r); this.x += (Math.cos(this.a) * this.set.speed - this.x / r * pull) * dt; this.y += (Math.sin(this.a) * this.set.speed - this.y / r * pull) * dt;
    if (Math.abs(this.x) > W) { this.x = Math.sign(this.x) * W; this.a = Math.PI - this.a; } if (Math.abs(this.y) > H) { this.y = Math.sign(this.y) * H; this.a = -this.a; }
    const p = this.way.at(-1); if (!p || Math.hypot(p[0] - this.x, p[1] - this.y) > 0.65) { this.way.push([this.x, this.y]); if (this.way.length > 700) this.way.shift(); }
    if (r < HOLE + 1.5) { this.safe = 0; if (this.lose('Too close to the dark star') && !this.over) { this.x = 0; this.y = this.size[1] - 10; this.a = -Math.PI / 2; this.scatter(0); this.way = []; } return; }
    for (const q of [...this.loose]) if (Math.hypot(q.x - this.x, q.y - this.y) < 6) { this.loose.splice(this.loose.indexOf(q), 1); this.tail += q.n; this.event('join', this.tail); } if (this.loose.length < 5) this.grow();
    // The pieces that touch the ring of fire eat, and stay there.
    if ((this.eatIn -= dt) <= 0) for (let i = 0; i < this.tail; i++) { const [a, b] = this.piece(i); if (Math.hypot(a, b) < FEED) { this.tail--; this.fed++; this.eatIn = 0.07; this.event('eat', { x: a, y: b }); if (this.fed >= this.set.need) return this.win(); break; } }
    if ((this.rockIn -= dt) <= 0 && this.rocks.length < 9) { const side = this.rnd() < 0.5 ? -1 : 1, up = this.rnd() < 0.5, r = 2.4 + this.rnd() * 2.2, x = up ? (this.rnd() * 2 - 1) * W : side * (W + 8), y = up ? side * (H + 8) : (this.rnd() * 2 - 1) * H, a = Math.atan2((this.rnd() - 0.5) * H - y, (this.rnd() - 0.5) * W - x), v = 11 + this.rnd() * 9; this.rocks.push({ x, y, r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, look: Math.floor(this.rnd() * 1e6) }); this.rockIn = this.set.rocks * (0.7 + this.rnd() * 0.6); }
    for (const q of [...this.rocks]) { q.x += q.vx * dt; q.y += q.vy * dt; const d = Math.hypot(q.x, q.y); if (d < HOLE || Math.abs(q.x) > W + 14 || Math.abs(q.y) > H + 14) { this.rocks.splice(this.rocks.indexOf(q), 1); continue; } if (Math.hypot(q.x - this.x, q.y - this.y) < q.r + 1.8 && this.lose('Into a stone')) { this.rocks.splice(this.rocks.indexOf(q), 1); if (this.over) return; continue; } if (!q.cut) for (let i = 0; i < this.tail; i++) { const [a, b] = this.piece(i); if (Math.hypot(q.x - a, q.y - b) < q.r + 0.6) { q.cut = true; const n = this.scatter(i); this.event('cut', n); break; } } }
  }
  // The pieces behind i let go, and wait where they are.
  scatter(i) { const n = this.tail - i; if (n <= 0) return 0; for (let j = i; j < this.tail; j += 3) { const [x, y] = this.piece(j); if (Math.hypot(x, y) > HOLE + 4) this.loose.push({ x, y, n: Math.min(3, this.tail - j), t: this.t }); } this.tail = i; return n; }
  done() { return Math.min(1, this.fed / this.set.need); }
  hud() { return [`${this.fed}/${this.set.need}`, 'fed']; }
}

// ---- 6. The song: colors fall on the beat, each has to be touched when it reaches the line. ----
// Each letter is half a beat. 0 to 3: a color. A: 0 and 2. B: 1 and 3. C: 0 and 3. A dot is quiet.
export const SONG = ['0...1...2...1...', '0...1...2...3...', '0.1.2...3.2.1...', '0.1.2...1.2.3...', 'A...1.2.B...2.1.', '0.1.2.3.C...C...', '3.2.1.2.3.2.1...', '0.0.2.2.1.1.3...', 'A..1..2.B..2..1.', '0.12..3.0.12..3.', '3.21..0.3.21..0.', 'A.1.B.2.A.1.C...', '0123..2.3210..1.', 'A.B.A.B.0.1.2.3.', '3.2.1.0.0.1.2.3.', 'A...B...C.......'].join('');
const CODE = { A: [0, 2], B: [1, 3], C: [0, 3] };
export class Song extends Act {
  constructor(...a) { super(...a); this.kind = 'song'; this.lives = 0; this.power = 0.6; this.row = 0; this.best = 0; this.lit = [-9, -9, -9, -9]; this.notes = []; [...SONG].forEach((c, i) => { if (c !== '.') for (const n of CODE[c] || [+c]) this.notes.push({ n, at: 2.6 + i * this.set.beat / 2, hit: 0, gone: false }); }); this.end = 2.6 + SONG.length * this.set.beat / 2 - this.set.beat * 2.5; this.beatNo = 0; }
  // A color is touched.
  play(n) {
    if (this.over) return; this.lit[n] = this.t; const q = this.notes.find(q => q.n === n && !q.hit && !q.gone && Math.abs(q.at - this.t) < this.set.room); if (!q) { const soon = this.notes.some(q => !q.hit && !q.gone && Math.abs(q.at - this.t) < 1.2); if (soon) { this.row = 0; this.power = Math.max(0.02, this.power - 0.03); } this.event('wrong', n); return; }
    q.hit = this.t; const good = Math.abs(q.at - this.t) < this.set.room * 0.45; this.row++; this.best = Math.max(this.best, this.row); this.power = Math.min(1, this.power + (good ? 0.03 : 0.018)); this.event('hit', { n, good });
  }
  step(dt) {
    if (this.t > 2.6 + this.beatNo * this.set.beat - 0.001) { this.event('beat', this.beatNo); this.beatNo++; }
    for (const q of this.notes) if (!q.hit && !q.gone && this.t > q.at + this.set.room) { q.gone = true; this.row = 0; this.power -= this.set.cost; this.event('miss', q.n); if (this.power <= 0) { this.power = 0; this.over = true; this.event('dead'); return; } }
    if (this.t > this.end) this.win();
  }
  done() { return clamp((this.t - 2.6) / (this.end - 2.6), 0, 1); }
  hud() { return [Math.round(this.done() * 100) + '%', 'of the song']; }
}
export const ACTS = { sling: Sling, beam: Beam, rope: Rope, land: Land, tail: Tail, song: Song };
