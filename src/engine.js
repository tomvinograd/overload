// The rules of the game. No screen, no sound: everything here can run in Node.
export const CONTROLS = ['throttle', 'switches', 'slider', 'plug', 'wheel', 'seq', 'button', 'knob', 'rocks'];
// Controls with a part that can break off and float away. Until it is back, that control does not work.
export const PARTS = { knob: 'Knob', throttle: 'Lever', slider: 'Slider', switches: 'Switch', seq: 'Button', wheel: 'Wheel', button: 'Pump' };
export const LIVES = 3;
// After a lost life every other task gets at least this many seconds, so one slip does not cost all lives.
const MERCY = 3;

// Seconds a task gets at the start of a round.
const BASE = { knob: 9, throttle: 8, slider: 8, switches: 9, seq: 10, wheel: 10, mash: 9, hold: 9, plug: 9, rocks: 11, fix: 9 };
// No matter how fast it gets, a task never has less than this.
const FLOOR = { knob: 2.2, throttle: 1.9, slider: 1.9, switches: 2.4, seq: 3, wheel: 3.2, mash: 3, hold: 3.6, plug: 2.1, rocks: 3.4, fix: 2.6 };

// Special tasks send one of these to the rival: a task, and trouble in the cockpit.
export const ATTACKS = {
  rocks: { name: 'Rock storm', fx: 'shake' },
  switches: { name: 'Short circuit', fx: 'dark' },
  wheel: { name: 'Steam leak', fx: 'fog' },
  seq: { name: 'Virus', fx: 'glitch' },
  button: { name: 'Overheating', fx: 'shake' },
  knob: { name: 'Power surge', fx: 'dark' },
  plug: { name: 'Signal loss', fx: 'glitch' },
  fix: { name: 'Hull breach', fx: 'shake' },
};
export const FX_SECONDS = 6;

export function pace(t) {
  let mult = 0.34 + 0.66 * Math.exp(-t / 85);
  if (t > 110) mult *= Math.exp(-(t - 110) / 110);
  return {
    every: 1.25 + 2.9 * Math.exp(-t / 65),
    cap: Math.min(7, 2 + Math.floor(t / 22)),
    mult,
    goldEvery: 9 + 3 * Math.exp(-t / 60),
    breakEvery: 6 + 6 * Math.exp(-t / 50),
  };
}

export function seconds(kind, t, factor = 1) {
  return Math.max(FLOOR[kind], BASE[kind] * pace(t).mult * factor);
}

export class Engine {
  constructor(on = () => {}, rnd = Math.random) {
    this.on = on; this.rnd = rnd;
    this.t = 0; this.dead = false; this.lives = LIVES; this.tasks = []; this.waiting = []; this.fx = {};
    this.done = 0; this.sent = 0; this.ids = 0;
    this.nextSpawn = 0.2; this.nextGold = 6; this.nextBreak = 8; this.last = null;
    this.held = {};
    this.ctl = { knob: this.int(0, 9), throttle: this.int(1, 5), slider: this.int(1, 8), switches: this.int(0, 15), plug: this.int(0, 3) };
  }
  int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  other(a, b, not, gap = 1) { let v; do v = this.int(a, b); while (Math.abs(v - not) < gap); return v; }
  busy(control) { return this.tasks.find(k => k.control === control); }
  free() { return CONTROLS.filter(c => !this.busy(c)); }

  make(control, source, extra = {}) {
    const lvl = Math.min(1, this.t / 100), hard = source === 'normal' ? 0 : 1;
    const k = { id: ++this.ids, control, kind: control, source, prog: 0, ...extra };
    if (k.fix) { k.kind = 'fix'; k.part = control === 'switches' || control === 'seq' ? this.int(0, 3) : 0; }
    else this.demand(k, control, lvl, hard);
    k.total = k.left = seconds(k.kind, this.t, source === 'gold' ? 1.15 : source === 'attack' ? 1.1 : 1);
    this.tasks.push(k); this.last = control;
    this.on('task', k);
    return k;
  }
  demand(k, control, lvl, hard) {
    if (control === 'knob') k.want = this.other(0, 9, this.ctl.knob, 2);
    if (control === 'throttle') k.want = this.other(1, 5, this.ctl.throttle);
    if (control === 'slider') k.want = this.other(1, 8, this.ctl.slider, 2);
    if (control === 'plug') k.want = this.other(0, 3, this.ctl.plug);
    if (control === 'switches') {
      const flips = Math.min(4, 1 + hard + this.int(0, 1) + (lvl > 0.5 ? 1 : 0)), order = [0, 1, 2, 3].sort(() => this.rnd() - 0.5);
      k.want = order.slice(0, flips).reduce((m, i) => m ^ (1 << i), this.ctl.switches);
    }
    if (control === 'seq') {
      const n = 3 + hard + (lvl > 0.6 ? 1 : 0);
      k.want = Array.from({ length: n }, () => this.int(0, 3));
    }
    if (control === 'wheel') k.want = 2 + hard + (lvl > 0.6 ? 1 : 0);
    if (control === 'button') {
      k.kind = this.rnd() < 0.6 ? 'mash' : 'hold';
      k.want = k.kind === 'mash' ? 7 + hard * 3 + Math.round(lvl * 3) : 1.5 + hard * 0.5;
    }
    if (control === 'rocks') k.want = 2 + hard * 2 + (lvl > 0.5 ? 1 : 0);
  }

  pick(parts) {
    const f = this.free().filter(c => !parts || c in PARTS), g = f.filter(c => c !== this.last);
    const from = g.length ? g : f;
    return from.length ? from[this.int(0, from.length - 1)] : null;
  }

  attacked(kind, from) {
    if (this.dead) return;
    if (!ATTACKS[kind]) kind = 'rocks';
    this.fx[ATTACKS[kind].fx] = FX_SECONDS;
    this.on('fx', ATTACKS[kind].fx);
    this.waiting.push({ attack: kind, from });
    this.unload();
  }
  unload() {
    while (this.waiting.length) {
      const w = this.waiting[0];
      let control = w.attack === 'fix' ? this.pick(true) : w.attack;
      const there = control && this.busy(control);
      if (there && there.source === 'attack') control = this.pick();
      else if (there) this.drop(there);
      if (!control) return;
      this.waiting.shift();
      this.make(control, 'attack', w.attack === 'fix' ? { ...w, fix: true } : w);
    }
  }
  drop(k) { this.tasks = this.tasks.filter(x => x !== k); this.on('gone', k); }

  finish(k) {
    this.tasks = this.tasks.filter(x => x !== k);
    this.done++;
    if (k.source === 'gold') this.sent++;
    this.on('done', k);
    // A new thing to do comes quickly when the board is empty.
    if (!this.tasks.some(x => x.source !== 'gold')) this.nextSpawn = Math.min(this.nextSpawn, 0.35);
  }

  // Time ran out on a task: a life is gone, and with the last one the ship.
  miss(k) {
    this.lives--;
    if (this.lives <= 0) { this.dead = true; this.killer = k; this.on('dead', k); return; }
    this.drop(k);
    for (const o of this.tasks) o.left = Math.max(o.left, Math.min(MERCY, o.total));
    this.nextSpawn = Math.max(this.nextSpawn, 1);
    this.on('hurt', k);
  }

  tick(dt) {
    if (this.dead) return;
    this.t += dt;
    for (const f in this.fx) if ((this.fx[f] -= dt) <= 0) { delete this.fx[f]; this.on('fxend', f); }
    for (const k of [...this.tasks]) {
      if (k.kind === 'hold') {
        if (this.held.button) { k.prog += dt; if (k.prog >= k.want) { this.finish(k); continue; } } else k.prog = 0;
      } else if (k.kind !== 'fix' && k.control in this.ctl) {
        // Passing over the right place is not enough: let go there, or stay a moment.
        if (this.ctl[k.control] === k.want) { k.rest = (k.rest || 0) + dt; if (!this.held[k.control] || k.rest > 0.3) { this.finish(k); continue; } } else k.rest = 0;
      }
      k.left -= dt;
      if (k.left <= 0) {
        if (k.source === 'gold') this.drop(k);
        else { this.miss(k); if (this.dead) return; }
      }
    }
    this.unload();
    const p = pace(this.t);
    if ((this.nextSpawn -= dt) <= 0) {
      if (this.tasks.filter(k => k.source !== 'gold').length < p.cap) {
        const c = this.pick(); if (c) this.make(c, 'normal');
        this.nextSpawn = p.every * (0.8 + this.rnd() * 0.4);
      } else this.nextSpawn = 0.3;
    }
    if ((this.nextBreak -= dt) <= 0) {
      const c = this.tasks.filter(k => k.source !== 'gold').length < p.cap && this.pick(true);
      if (c) { this.make(c, 'normal', { fix: true }); this.nextBreak = p.breakEvery * (0.8 + this.rnd() * 0.4); this.nextSpawn = Math.max(this.nextSpawn, p.every * 0.6); } else this.nextBreak = 0.5;
    }
    if ((this.nextGold -= dt) <= 0) {
      const c = !this.tasks.some(k => k.source === 'gold') && this.pick();
      if (c) { const names = Object.keys(ATTACKS); this.make(c, 'gold', { attack: names[this.int(0, names.length - 1)] }); }
      this.nextGold = p.goldEvery;
    }
  }

  // What the hands do.
  hold(control, on) { this.held[control] = on; if (control === 'button' && on) this.press(); }
  set(control, v) { if (this.ctl[control] === v) return false; this.ctl[control] = v; return true; }
  toggle(i) { this.ctl.switches ^= 1 << i; }
  press() { const k = this.busy('button'); if (k && k.kind === 'mash' && ++k.prog >= k.want) this.finish(k); }
  turn(rad) { const k = this.busy('wheel'); if (k?.kind === 'wheel') { k.prog += rad / (2 * Math.PI); if (Math.abs(k.prog) >= k.want) this.finish(k); } }
  color(i) {
    const k = this.busy('seq'); if (k?.kind !== 'seq') return;
    if (k.want[k.prog] === i) { if (++k.prog >= k.want.length) this.finish(k); }
    else { k.prog = k.want[0] === i ? 1 : 0; this.on('wrong', k); }
  }
  attach(k) { if (!this.dead && k.kind === 'fix' && this.tasks.includes(k)) this.finish(k); }
  rock() { const k = this.busy('rocks'); if (k && ++k.prog >= k.want) this.finish(k); }

  calm() { this.nextSpawn = this.nextGold = this.nextBreak = 1e9; for (const k of [...this.tasks]) this.drop(k); }

  load() {
    const must = this.tasks.filter(k => k.source !== 'gold');
    return { n: must.length, u: must.reduce((m, k) => Math.min(m, k.left / k.total), 1) };
  }
}

// The computer rival: the same tasks at the same pace, done one after the other.
export const LEVELS = { easy: 2.45, normal: 1.85, hard: 1.45 };
export class Bot {
  constructor(level, on = () => {}, rnd = Math.random) {
    this.hand = LEVELS[level]; this.on = on; this.rnd = rnd;
    this.t = 0; this.dead = false; this.lives = LIVES; this.q = []; this.job = null;
    this.nextSpawn = 0.5; this.nextGold = 7;
  }
  add(source) {
    const kinds = Object.keys(BASE), kind = kinds[Math.floor(this.rnd() * kinds.length)];
    const s = seconds(kind, this.t, source === 'gold' ? 1.15 : source === 'attack' ? 1.1 : 1);
    this.q.push({ source, left: s, total: s, work: this.hand * (0.6 + this.rnd() * 0.8) * (source === 'normal' ? 1 : 1.3) });
  }
  attacked() { if (!this.dead) { this.add('attack'); this.slow = FX_SECONDS; } }
  tick(dt) {
    if (this.dead) return;
    this.t += dt; if (this.slow > 0) this.slow -= dt;
    if (!this.q.includes(this.job)) this.job = null;
    if (!this.job && this.q.length) {
      const must = this.q.filter(k => k.source !== 'gold').sort((a, b) => a.left - b.left);
      const gold = this.q.find(k => k.source === 'gold');
      this.job = gold && (!must.length || (must.length < 2 && must[0].left > gold.work + must[0].work + 0.8)) ? gold : must[0] || gold;
    }
    if (this.job && (this.job.work -= dt * (this.slow > 0 ? 0.8 : 1)) <= 0) {
      const k = this.job; this.q = this.q.filter(x => x !== k); this.job = null;
      if (k.source === 'gold') { const n = Object.keys(ATTACKS); this.on('attack', n[Math.floor(this.rnd() * n.length)]); }
      if (!this.q.length) this.nextSpawn = Math.min(this.nextSpawn, 0.35);
    }
    for (const k of [...this.q]) if ((k.left -= dt) <= 0) {
      if (k.source === 'gold') this.q = this.q.filter(x => x !== k);
      else {
        if (--this.lives <= 0) { this.dead = true; this.on('dead', this.t); return; }
        this.q = this.q.filter(x => x !== k); for (const o of this.q) o.left = Math.max(o.left, Math.min(MERCY, o.total));
        this.nextSpawn = Math.max(this.nextSpawn, 1);
      }
    }
    const p = pace(this.t);
    if ((this.nextSpawn -= dt) <= 0) { if (this.q.length < p.cap) this.add('normal'); this.nextSpawn = p.every * (0.8 + this.rnd() * 0.4); }
    if ((this.nextGold -= dt) <= 0) { if (!this.q.some(k => k.source === 'gold')) this.add('gold'); this.nextGold = p.goldEvery; }
  }
  load() {
    const must = this.q.filter(k => k.source !== 'gold');
    return { n: must.length, u: must.reduce((m, k) => Math.min(m, k.left / k.total), 1) };
  }
}
