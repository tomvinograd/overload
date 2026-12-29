// How hard each flight of the campaign is: a made-up player who needs `hand` seconds for a task, one after the other.
import { Story } from '../src/engine.js'; import { CHAPTERS, ENDS } from '../src/story.js';
export function flight(ch, hand, ease = 1) {
  let gone = false; const work = new Map(), e = new Story(ch, ease, (t, k) => { if (t === 'task') work.set(k, hand * (0.6 + Math.random() * 0.8) * (e.broken.has(k.control) ? 1.7 : 1) + (k.kind === 'hold' ? 0.8 : 0)); if (t === 'arrived') gone = true; }); let job = null;
  for (let i = 0; i < 9000 && !gone && !e.dead; i++) {
    e.tick(0.04); if (!e.tasks.includes(job)) job = null;
    const must = e.tasks.filter(k => k.source !== 'gold').sort((a, b) => a.left - b.left); job ||= must[0] || e.tasks[0]; if (job) { work.set(job, work.get(job) - 0.04); if (work.get(job) <= 0) { const k = job; job = null; const p = e.broken.get(k.control); if (p) e.attach(p); e.finish(k); } }
  }
  return { won: gone, s: e.flown, years: e.years(), e };
}
if (process.argv[1].endsWith('story-pace.mjs')) for (const [n, c] of [...CHAPTERS.entries(), ...Object.entries(ENDS)]) console.log(String(n).padEnd(7), [2.45, 1.85, 1.45].map(h => { const a = Array.from({ length: 300 }, () => flight(c, h)); return `hand ${h}: wins ${Math.round(a.filter(x => x.won).length / 3)}% ${Math.round(a.reduce((s, x) => s + x.s, 0) / 300)}s ${c.rate ? Math.round(a.reduce((s, x) => s + x.years, 0) / 300) + 'y ' : ''}`; }).join(' | '));
