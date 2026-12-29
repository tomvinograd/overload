// How long a flight lasts for a clumsy pilot: decides twice a second, acts late, and is wrong now and then.
import { Flight, FLIGHTS, autopilot } from '../src/flight.js';
export const clumsy = (late, wrong) => { let next = 0, queue = []; return e => { if (e.t >= next) { next = e.t + 0.4; const old = { ...e.keys }; autopilot(e); const k = { ...e.keys }; if (Math.random() < wrong) [k.left, k.right, k.up, k.down] = [k.right, k.left, k.down, k.up]; Object.assign(e.keys, old); queue.push([e.t + late, k]); } while (queue.length && queue[0][0] <= e.t) Object.assign(e.keys, queue.shift()[1]); }; };
for (const l of Object.keys(FLIGHTS)) for (const [name, late, wrong] of [['beginner', 0.6, 0.3], ['used to it', 0.35, 0.12], ['good', 0.2, 0.03]]) {
  const r = Array.from({ length: 21 }, () => { const e = new Flight(l), p = clumsy(late, wrong); while (!e.over && e.t < 400) { p(e); e.step(1 / 60); } return e; }).sort((a, b) => a.t - b.t), m = r[10]; console.log(l.padEnd(7), name.padEnd(11), Math.round(r[5].t) + ' / ' + Math.round(m.t) + ' / ' + Math.round(r[15].t) + ' s', 'score', Math.round(m.score), 'rings', m.rings, 'close', m.close);
}
