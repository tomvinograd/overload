// The rules of the game. No screen, no sound: everything here can run in Node.
export const CONTROLS = ['throttle', 'switches', 'slider', 'plug', 'wheel', 'seq', 'button', 'knob', 'rocks'];
// Controls with a part that can break off and float away. Until it is back, that control does not work.
// A loose part is no task: it can stay off for as long as nothing needs it. A task that needs it gets more time, to put it back first.
export const PARTS = { knob: 'Knob', throttle: 'Lever', slider: 'Slider', switches: 'Switch', seq: 'Button', wheel: 'Wheel', button: 'Pump' };
export const LIVES = 3;
const LOOSE_MOST = 3, REPAIR = 0.45;       // how many break off by themselves; REPAIR: part of the time of 'fix' that is added
// After a lost life every other task gets at least this many seconds, so one slip does not cost all lives.
const MERCY = 3;

// Seconds a task gets at the start of a round.
const BASE = { knob: 9, throttle: 8, slider: 8, switches: 9, seq: 10, wheel: 10, mash: 9, hold: 9, plug: 9, rocks: 11, fix: 9 };
// No matter how fast it gets, a task never has less than this.
const FLOOR = { knob: 2.2, throttle: 1.9, slider: 1.9, switches: 2.4, seq: 3, wheel: 3.2, mash: 3, hold: 3.6, plug: 2.1, rocks: 3.4, fix: 2.6 };

// A game is rounds of tasks with a break between them. In the break each pilot picks one attack for the next round.
// Its level says how hard the optional tasks are that send it: harder ones send worse trouble.
export const ROUND_SECONDS = 20;
export const LEVEL_NAMES = ['Easy', 'Medium', 'Hard'];
export const ATTACKS = {
  jam: { level: 1, name: 'Radio jam', hint: 'Radio to retune', gives: ['slider'] },
  surge: { level: 1, name: 'Power surge', hint: 'Power to reset', gives: ['knob'] },
  rocks: { level: 1, name: 'Rock storm', hint: '2 rocks to shoot', gives: ['rocks'] },
  leak: { level: 2, name: 'Steam leak', hint: 'Valve to spin, in fog', gives: ['wheel'], fx: 'fog' },
  breach: { level: 2, name: 'Hull breach', hint: 'A part you need breaks off', gives: ['fix'], fx: 'shake' },
  blackout: { level: 2, name: 'Blackout', hint: 'Switches to set, lights out', gives: ['switches'], fx: 'dark' },
  virus: { level: 3, name: 'Virus', hint: 'Color code, cards jump', gives: ['seq'], fx: 'glitch' },
  meltdown: { level: 3, name: 'Meltdown', hint: '2 long tasks, in fog', gives: ['button', 'wheel'], fx: 'fog' },
  breakup: { level: 3, name: 'Break-up', hint: '2 parts you need break off', gives: ['fix', 'fix'], fx: 'shake' },
};
export const DEFAULT_ATTACK = 'jam';
// Controls whose tasks can be optional at each level.
const OPTIONAL = [['knob', 'throttle', 'slider', 'plug', 'switches'], ['switches', 'seq', 'wheel', 'button', 'rocks'], ['seq', 'wheel', 'button', 'rocks']];
const GOLD_TIME = [1.3, 1.25, 1.2];
export const FX_SECONDS = 6;

export function pace(t) {
  let mult = 0.34 + 0.66 * Math.exp(-t / 85);
  if (t > 110) mult *= Math.exp(-(t - 110) / 110);
  return {
    every: 1.25 + 2.9 * Math.exp(-t / 65),
    cap: Math.min(7, 2 + Math.floor(t / 22)),
    mult,
    goldEvery: 6.5 + 1.5 * Math.exp(-t / 60),
    breakEvery: 6 + 6 * Math.exp(-t / 50),
  };
}

export function seconds(kind, t, factor = 1) {
  return Math.max(FLOOR[kind], BASE[kind] * pace(t).mult * factor);
}

const MANY = ['seq', 'switches'];     // controls of four pieces; one of them comes off, not all
export class Engine {
  constructor(on = () => {}, rnd = Math.random) {
    this.on = on; this.rnd = rnd;
    this.t = 0; this.dead = false; this.lives = LIVES; this.tasks = []; this.waiting = []; this.fx = {};
    this.done = 0; this.sent = 0; this.ids = 0;
    this.nextSpawn = 0.2; this.nextGold = 1e9; this.nextBreak = 8; this.last = null;
    this.round = 1; this.roundLeft = ROUND_SECONDS; this.resting = false; this.plan = null;     // plan: the attack picked for this round
    this.held = {}; this.broken = new Map();      // broken: control -> its loose part
    this.ctl = { knob: this.int(0, 9), throttle: this.int(1, 5), slider: this.int(1, 8), switches: this.int(0, 15), plug: this.int(0, 3) };
  }
  int(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  other(a, b, not, gap = 1) { let v; do v = this.int(a, b); while (Math.abs(v - not) < gap); return v; }
  busy(control) { return this.tasks.find(k => k.control === control); }
  free() { return CONTROLS.filter(c => !this.busy(c)); }

  make(control, source, extra = {}) {
    const lvl = Math.min(1, this.t / 100), level = ATTACKS[extra.attack]?.level || 1, hard = source === 'gold' ? level - 1 : source === 'attack' && level > 1 ? 1 : 0;
    const k = { id: ++this.ids, control, kind: control, source, prog: 0, ...extra };
    this.demand(k, control, lvl, hard);
    // needs: this task is about the loose part, so it has to ask for it.
    const p = this.broken.get(control); if (k.needs && p && !this.blocked(k)) { if (control === 'seq') k.want[this.int(0, k.want.length - 1)] = p.part; else k.want ^= 1 << p.part; }
    k.total = k.left = seconds(k.kind, this.t, source === 'gold' ? GOLD_TIME[level - 1] : source === 'attack' ? 1.1 : 1) + (this.blocked(k) ? seconds('fix', this.t) * REPAIR : 0);
    this.tasks.push(k); this.last = control;
    this.on('task', k);
    return k;
  }
  // A part comes off, and goes back on.
  snap(control) {
    if (this.broken.has(control)) return;
    const p = { id: 'p' + ++this.ids, control, part: MANY.includes(control) ? this.int(0, 3) : 0 };
    this.held[control] = false; this.broken.set(control, p); this.on('break', p);
  }
  // Four colors and four switches: with one of them off, the others still work. Only a task that needs the missing one has to wait for it.
  off(control, i) { const p = this.broken.get(control); return !!p && (!MANY.includes(control) || p.part === i); }
  blocked(k) {
    const p = this.broken.get(k.control); if (!p) return false;
    return k.control === 'seq' ? k.want.indexOf(p.part, k.prog) >= 0 : k.control === 'switches' ? ((k.want ^ this.ctl.switches) >> p.part & 1) === 1 : true;
  }
  attach(p) { if (!this.dead && this.broken.get(p.control) === p) { this.broken.delete(p.control); this.on('fixed', p); } }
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
      k.want = Array.from({ length: Math.min(n, 5) }, () => this.int(0, 3));
    }
    if (control === 'wheel') k.want = 2 + hard + (lvl > 0.6 ? 1 : 0);
    if (control === 'button') {
      if (k.kind === 'button') k.kind = this.rnd() < 0.6 ? 'mash' : 'hold';
      k.want = k.kind === 'mash' ? 7 + hard * 3 + Math.round(lvl * 3) : 1.5 + hard * 0.5;
    }
    if (control === 'rocks') k.want = 2 + hard * 2 + (lvl > 0.5 ? 1 : 0);
  }

  pick(among) {
    const f = this.free().filter(c => !among || among.includes(c)), g = f.filter(c => c !== this.last);
    const from = g.length ? g : f;
    return from.length ? from[this.int(0, from.length - 1)] : null;
  }

  attacked(kind, from) {
    if (this.dead) return;
    if (!Object.hasOwn(ATTACKS, kind)) kind = DEFAULT_ATTACK;
    const a = ATTACKS[kind]; a.gives.forEach((give, i) => this.waiting.push({ attack: kind, from, give, fx: i ? null : a.fx }));
    if (!this.resting) this.unload();       // what comes in the break waits for the next round
  }
  unload() {
    while (this.waiting.length) {
      const w = this.waiting[0], fix = w.give === 'fix';
      const parts = Object.keys(PARTS), whole = parts.filter(c => !this.broken.has(c));
      let control = fix ? this.pick(whole) || this.pick(parts) : w.give;
      const there = control && this.busy(control);
      if (there && there.source === 'attack') control = this.pick();
      else if (there) this.drop(there);
      if (!control) return;
      this.waiting.shift();
      if (w.fx) { this.fx[w.fx] = FX_SECONDS; this.on('fx', w.fx); }
      if (fix) this.snap(control);
      this.make(control, 'attack', { attack: w.attack, from: w.from, needs: fix });
    }
  }
  // The round is over: the console is cleared, but attacks that were not dealt with come back in the next one.
  rest() {
    this.resting = true;
    for (const k of [...this.tasks]) { this.drop(k); if (k.source === 'attack') this.waiting.push({ attack: k.attack, from: k.from, give: k.control }); }
    for (const f in this.fx) { delete this.fx[f]; this.on('fxend', f); }
    this.on('rest');
  }
  next(plan) {
    if (!this.resting) return;
    this.plan = Object.hasOwn(ATTACKS, plan) ? plan : DEFAULT_ATTACK; this.round++; this.roundLeft = ROUND_SECONDS; this.resting = false;
    this.nextSpawn = 0.5; this.nextGold = 1.6; this.nextBreak = Math.max(3, Math.min(this.nextBreak, 8)); this.on('round');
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
    if (this.dead || this.resting) return;
    this.t += dt;
    if ((this.roundLeft -= dt) <= 0) { this.rest(); return; }
    for (const f in this.fx) if ((this.fx[f] -= dt) <= 0) { delete this.fx[f]; this.on('fxend', f); }
    for (const k of [...this.tasks]) {
      if (this.broken.has(k.control) && !MANY.includes(k.control)) k.prog = 0;
      else if (k.kind === 'hold') {
        if (this.held.button) { k.prog += dt; if (k.prog >= k.want) { this.finish(k); continue; } } else k.prog = 0;
      } else if (k.control in this.ctl) {
        // Passing over the right place is not enough: let go there, or stay a moment.
        if (this.ctl[k.control] === k.want) { k.rest = (k.rest || 0) + dt; if (!this.held[k.control] || k.rest > 0.3) { this.finish(k); continue; } } else k.rest = 0;
      }
      if (!k.free) k.left -= dt;
      if (k.left <= 0) {
        if (k.source === 'gold') this.drop(k);
        else { this.miss(k); if (this.dead) return; }
      }
    }
    if (this.over) return;
    this.unload();
    const p = pace(this.t);
    if ((this.nextSpawn -= dt) <= 0) {
      if (this.tasks.filter(k => k.source !== 'gold').length < p.cap) {
        const c = this.pick(); if (c) this.make(c, 'normal');
        this.nextSpawn = p.every * (0.8 + this.rnd() * 0.4);
      } else this.nextSpawn = 0.3;
    }
    if ((this.nextBreak -= dt) <= 0) {
      const c = this.broken.size < LOOSE_MOST && this.pick(Object.keys(PARTS).filter(x => !this.broken.has(x)));
      if (c) { this.snap(c); this.nextBreak = p.breakEvery * (0.8 + this.rnd() * 0.4); } else this.nextBreak = 0.5;
    }
    if ((this.nextGold -= dt) <= 0) {
      const c = this.plan && !this.tasks.some(k => k.source === 'gold') && this.pick(OPTIONAL[ATTACKS[this.plan].level - 1]);
      if (c) this.make(c, 'gold', { attack: this.plan });
      this.nextGold = c ? p.goldEvery : 0.7;
    }
  }

  // What the hands do.
  hold(control, on) { if (on && this.broken.has(control)) return; this.held[control] = on; if (control === 'button' && on) this.press(); }
  set(control, v) { if (this.broken.has(control) || this.ctl[control] === v) return false; this.ctl[control] = v; return true; }
  toggle(i) { if (!this.off('switches', i)) this.ctl.switches ^= 1 << i; }
  press() { const k = this.busy('button'); if (k && k.kind === 'mash' && ++k.prog >= k.want) this.finish(k); }
  turn(rad) { if (this.broken.has('wheel')) return; const k = this.busy('wheel'); if (k?.kind === 'wheel') { k.prog += rad / (2 * Math.PI); if (Math.abs(k.prog) >= k.want) this.finish(k); } }
  color(i) {
    const k = !this.off('seq', i) && this.busy('seq'); if (k?.kind !== 'seq') return;
    if (k.want[k.prog] === i) { if (++k.prog >= k.want.length) this.finish(k); }
    else { k.prog = k.want[0] === i ? 1 : 0; this.on('wrong', k); }
  }
  rock() { const k = this.busy('rocks'); if (k && ++k.prog >= k.want) this.finish(k); }

  calm() { this.roundLeft = this.nextSpawn = this.nextGold = this.nextBreak = 1e9; for (const k of [...this.tasks]) this.drop(k); }

  load() {
    const must = this.tasks.filter(k => k.source !== 'gold');
    return { n: must.length, u: must.reduce((m, k) => Math.min(m, k.left / k.total), 1) };
  }
}

// Practice, alone: nobody attacks, and a miss costs nothing.
// learn: every task in turn, first without a timer, then with one. one: the control picked by hand, again and again, faster while
// it goes well. all: like a real flight; a miss makes it slower.
export const LESSONS = ['knob', 'throttle', 'slider', 'switches', 'seq', 'wheel', 'mash', 'hold', 'plug', 'rocks', 'fix'];
export class Practice extends Engine {
  constructor(mode, on, rnd) {
    super(on, rnd); this.mode = mode; this.roundLeft = Infinity; this.gap = 0.4;
    this.step = 0; this.only = null; this.turns = 0; this.speed = {}; this.over = false;
    this.row = 0; this.bestRow = 0; this.missed = 0; this.misses = {};
  }
  choose(control) {
    // A press beside a loose part is a missed grab, not a wish for rocks.
    if (this.mode !== 'one' || control === this.only || (control === 'rocks' && this.broken.size)) return;
    for (const k of [...this.tasks]) this.drop(k); for (const p of [...this.broken.values()]) this.attach(p);
    this.only = control; this.turns = 0; this.gap = 0.5; this.on('chosen', control);
  }
  give() {
    if (this.mode === 'learn') {
      const kind = LESSONS[this.step >> 1], free = this.step % 2 === 0;
      if (kind === 'fix') { const c = [...this.broken.keys()][0] || this.pick(Object.keys(PARTS)); this.snap(c); this.make(c, 'normal', { free, lesson: 'fix', needs: true }); }
      else this.make(kind === 'mash' || kind === 'hold' ? 'button' : kind, 'normal', { kind, free });
      return;
    }
    const c = this.only, needs = c in PARTS && ++this.turns % 4 === 0; this.t = this.speed[c] || 0; if (needs) this.snap(c);
    this.make(c, 'normal', { free: !(c in this.speed), needs });
  }
  finish(k) {
    this.bestRow = Math.max(this.bestRow, ++this.row); this.gap = 0.55;
    if (this.mode === 'one') this.speed[k.control] = Math.min(160, (this.speed[k.control] || 0) + 6);
    super.finish(k);
    if (this.mode === 'learn' && ++this.step >= LESSONS.length * 2) { this.over = true; this.on('learned'); }
  }
  miss(k) {
    this.missed++; this.row = 0; this.gap = 0.9; this.misses[k.kind] = (this.misses[k.kind] || 0) + 1;
    this.drop(k);
    for (const o of this.tasks) o.left = Math.max(o.left, Math.min(MERCY, o.total));
    this.nextSpawn = Math.max(this.nextSpawn, 1);
    if (this.mode === 'learn') this.step--;          // once more without the timer
    if (this.mode === 'one') this.speed[k.control] = Math.max(0, (this.speed[k.control] || 0) - 15);
    if (this.mode === 'all') this.t *= 0.6;
    this.on('slip', k);
  }
  tick(dt) {
    if (this.over) return;
    if (this.mode === 'all') { super.tick(dt); return; }
    const t = this.t; this.nextSpawn = this.nextBreak = this.nextGold = 1e9; super.tick(dt); this.t = t;
    if (!this.over && !this.tasks.length && (this.mode === 'learn' || this.only) && (this.gap -= dt) <= 0) this.give();
  }
}

// One flight of the campaign (see story.js): only some of the controls, no rounds, and it ends when enough tasks are done.
// Optional tasks are help: a lost life comes back, or every task gets its full time again. ease: more time after failed tries.
export class Story extends Engine {
  constructor(ch, ease, on, rnd) {
    super(on, rnd); this.ch = ch; this.ease = ease; this.t = ch.from; this.flown = 0; this.over = false; this.beat = 0; this.quiet = 0;
    this.roundLeft = Infinity; this.nextBreak = ch.breaks ? 6 : Infinity; this.plan = ch.help ? DEFAULT_ATTACK : null; this.nextGold = ch.help ? 5 : Infinity;
  }
  free() { return super.free().filter(c => this.ch.kit.includes(c)); }
  pick(among) { const love = this.ch.love; return !among && love && love !== this.last && !this.busy(love) && this.rnd() < 0.5 ? love : super.pick(among); }
  make(...a) { const k = super.make(...a); k.left = k.total *= this.ease; return k; }
  years() { const { rate, years } = this.ch; return rate ? Math.round(Math.min(years[1], this.flown * rate)) : 0; }
  finish(k) {
    if (this.over) return;
    super.finish(k);
    if (k.source === 'gold') { const life = this.lives < LIVES; if (life) this.lives++; else for (const o of this.tasks) o.left = o.total; this.on('gift', life); }
    if (this.done >= this.ch.goal) { this.over = true; for (const o of [...this.tasks]) this.drop(o); for (const f in this.fx) { delete this.fx[f]; this.on('fxend', f); } this.on('arrived'); }
  }
  miss(k) { if (!this.over) super.miss(k); }
  tick(dt) {
    if (this.over || this.dead) return;
    this.flown += dt; const b = this.ch.beats[this.beat];
    if ((this.quiet -= dt) <= 0 && b && this.done >= b[0]) { this.beat++; this.quiet = 3.6; if (b[3]) { this.fx[b[3]] = FX_SECONDS; this.on('fx', b[3]); } this.on('beat', b); }
    super.tick(dt);
  }
}

// The computer rival: the same tasks at the same pace, done one after the other.
export const LEVELS = { easy: 2.45, normal: 1.85, hard: 1.45 };
export class Bot {
  constructor(level, on = () => {}, rnd = Math.random) {
    this.hand = LEVELS[level]; this.on = on; this.rnd = rnd;
    this.t = 0; this.dead = false; this.lives = LIVES; this.q = []; this.job = null;
    this.nextSpawn = 0.5; this.nextGold = 1e9; this.plan = null; this.level = Object.keys(LEVELS).indexOf(level) + 1;
  }
  add(source, level = 1) {
    const kinds = Object.keys(BASE), kind = kinds[Math.floor(this.rnd() * kinds.length)];
    const s = seconds(kind, this.t, source === 'gold' ? GOLD_TIME[level - 1] : source === 'attack' ? 1.1 : 1);
    this.q.push({ source, left: s, total: s, work: this.hand * (0.6 + this.rnd() * 0.8) * (source === 'normal' ? 1 : source === 'gold' ? [1, 1.3, 1.6][level - 1] : level > 1 ? 1.3 : 1) });
  }
  attacked(kind) { if (this.dead) return; const a = ATTACKS[kind]; for (const _ of a.gives) this.add('attack', a.level); if (a.fx) this.slow = FX_SECONDS; }
  rest() { this.q = this.q.filter(k => k.source === 'attack'); for (const k of this.q) k.left = k.total; this.job = null; }
  next() { const l = Object.keys(ATTACKS).filter(a => ATTACKS[a].level === this.level); this.plan = l[Math.floor(this.rnd() * l.length)]; this.nextSpawn = 0.5; this.nextGold = 1.6; }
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
      if (k.source === 'gold') this.on('attack', this.plan);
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
    if ((this.nextGold -= dt) <= 0) { if (this.plan && !this.q.some(k => k.source === 'gold')) this.add('gold', ATTACKS[this.plan].level); this.nextGold = p.goldEvery; }
  }
  load() {
    const must = this.q.filter(k => k.source !== 'gold');
    return { n: must.length, u: must.reduce((m, k) => Math.min(m, k.left / k.total), 1) };
  }
}
