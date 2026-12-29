// Small console tasks that come up while the ship is flown by hand. Rules only. Four buttons serve all of them.
export class Duty {
  // set: every (seconds between tasks), time (seconds for one). event: task, done, wrong, miss
  constructor(set, event = () => {}, rnd = Math.random) { Object.assign(this, { set, event, rnd, task: null, next: 5, done: 0, last: '' }); }
  give() {
    const int = n => Math.floor(this.rnd() * n), kinds = ['seq', 'pump', 'flip'].filter(k => k !== this.last), kind = this.last = kinds[int(kinds.length)], k = { kind, prog: 0, left: this.set.time, total: this.set.time };
    if (kind === 'seq') k.want = [int(4), int(4), int(4)]; if (kind === 'pump') { k.want = 6 + int(4); k.left = k.total = this.set.time * 0.85; } if (kind === 'flip') { k.now = int(16); do k.want = int(16); while (k.want === k.now); }
    this.task = k; this.event('task', k);
  }
  press(i) {
    const k = this.task; if (!k) return;
    if (k.kind === 'seq') { if (k.want[k.prog] === i) k.prog++; else { k.prog = k.want[0] === i ? 1 : 0; this.event('wrong', k); } if (k.prog < 3) return; }
    if (k.kind === 'pump' && ++k.prog < k.want) return; if (k.kind === 'flip' && (k.now ^= 1 << i) !== k.want) return;
    this.task = null; this.done++; this.next = this.set.every * (0.7 + this.rnd() * 0.6); this.event('done', k);
  }
  tick(dt) { const k = this.task; if (!k) { if ((this.next -= dt) <= 0) this.give(); return; } if ((k.left -= dt) <= 0) { this.task = null; this.next = this.set.every; this.event('miss', k); } }
}
