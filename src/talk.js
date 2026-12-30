// Talking with Knock: every word is a short row of colors (0 red, 1 blue, 2 green, 3 yellow). Rules only.
export const WORDS = { hello: [0, 1, 0], friend: [2, 0, 2], sun: [3, 3, 0], dark: [1, 1, 2], danger: [0, 0, 1], together: [2, 3, 2, 1], help: [1, 3, 1], go: [3, 0, 2], hungry: [2, 2, 3], home: [1, 0, 3], follow: [0, 3, 3, 1] };
// learn: Knock shows a word and the pilot repeats it. ask: what does Knock say? say: the pilot says it from memory.
export const TALKS = {
  1: [['learn', 'hello'], ['learn', 'friend'], ['ask', 'hello'], ['learn', 'sun'], ['learn', 'dark'], ['ask', 'sun'], ['ask', 'dark'], ['say', 'friend']],
  2: [['ask', 'friend'], ['learn', 'danger'], ['learn', 'together'], ['ask', 'dark'], ['ask', 'together'], ['say', 'sun'], ['say', 'together']],
  4: [['ask', 'hello'], ['learn', 'hungry'], ['learn', 'home'], ['ask', 'hungry'], ['learn', 'follow'], ['ask', 'home'], ['say', 'hungry'], ['say', 'follow']],
  3: [['learn', 'help'], ['ask', 'danger'], ['ask', 'dark'], ['say', 'friend'], ['say', 'together'], ['say', 'hello']],
};
export class Talk {
  // event: step, right (the word), wrong (true: Knock shows it again), end
  constructor(n, event = () => {}, rnd = Math.random) { Object.assign(this, { list: TALKS[n], event, rnd, at: -1, slips: 0 }); }
  start() { this.go(); }
  go() {
    this.at++; this.typed = []; this.tries = 0; if (this.at >= this.list.length) { this.over = true; this.event('end'); return; } [this.kind, this.word] = this.list[this.at];
    const known = new Set(Object.values(TALKS).flat().slice(0, Object.values(TALKS).flat().indexOf(this.list[this.at])).map(s => s[1])), mix = l => l.sort(() => this.rnd() - 0.5), rest = Object.keys(WORDS).filter(w => w !== this.word), others = [...mix(rest.filter(w => known.has(w))), ...mix(rest.filter(w => !known.has(w)))].slice(0, 2);      // wrong answers are words that were taught before, if there are enough
    this.choices = this.kind === 'ask' ? [this.word, ...others].sort(() => this.rnd() - 0.5) : []; this.event('step');
  }
  get shown() { return this.kind !== 'say' || this.tries > 1; }      // does Knock show the word?
  slip() { this.slips++; this.tries++; this.typed = []; this.event('wrong', this.shown); }
  press(i) { if (this.over || this.kind === 'ask') return; const w = WORDS[this.word]; if (this.typed.length >= w.length) return; this.typed.push(i); if (w[this.typed.length - 1] !== i) this.slip(); else if (this.typed.length === w.length) this.event('right', this.word); }
  pick(w) { if (this.over || this.kind !== 'ask') return; w === this.word ? this.event('right', w) : this.slip(); }
}
