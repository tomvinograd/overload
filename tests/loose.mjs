// One color button or one switch is off, and the task does not need it: the others work, with real touches. node tests/loose.mjs port|desk
import { open, wait, hands } from './lib.mjs'; import assert from 'node:assert';
const only = process.argv[2] || 'port', t = await open([only === 'desk' ? [1440, 810] : [393, 851, 1]], '?relay=ws://127.0.0.1:9'), p = t.pages[0], h = await hands(p, only !== 'desk');
await p.click('#practice'); await p.click('[data-mode=all]'); await p.waitForFunction(() => overload.view.live, { polling: 30, timeout: 9000 });
const set = (control, part, need) => p.evaluate((control, part, need) => {
  const e = overload.engine; e.nextSpawn = e.nextBreak = e.nextGold = 1e9; for (const k of [...e.tasks]) e.drop(k); for (const q of [...e.broken.values()]) e.attach(q);
  const rnd = e.rnd; e.rnd = () => (part + 0.5) / 4; e.snap(control); e.rnd = rnd; const o = [0, 1, 2, 3].filter(i => i !== part), k = e.make(control, 'normal'); k.left = k.total = 60;
  k.want = control === 'seq' ? (need ? [o[0], part, o[1]] : [o[0], o[1], o[2]]) : e.ctl.switches ^ (1 << o[0]) ^ (1 << o[1]) ^ (need ? 1 << part : 0); return { want: k.want, ctl: { ...e.ctl }, part: e.broken.get(control).part, done: e.done };
}, control, part, need), now = () => p.evaluate(() => ({ done: overload.engine.done, off: overload.engine.broken.size, card: document.querySelector('#cards')?.innerText || '' }));
for (const control of ['seq', 'switches']) for (let part = 0; part < 4; part++) {
  let k = await set(control, part, false); assert.equal(k.part, part); await wait(900); assert(!/repair/i.test((await now()).card), 'no repair is asked for'); if (!part) await p.screenshot({ path: `tests/out/${only}-loose-${control}.png` });
  await h.work(control, k); await wait(500); let n = await now(); assert.equal(n.done, k.done + 1, control + part + ' works without the missing one'); assert.equal(n.off, 1);
  k = await set(control, part, true); await wait(900); assert(/repair/i.test((await now()).card), 'a repair is asked for'); await h.work(control, k); await wait(400); assert.equal((await now()).done, k.done, 'the missing one is needed');
}
const k = await set('seq', 2, true); await wait(900); await h.work('fix'); await wait(200); assert.equal((await now()).off, 0); await h.work('seq', k); await wait(400); assert.equal((await now()).done, k.done + 1, 'after the repair');
console.log(only, 'loose ok, errors', t.errors.filter(e => !/WebSocket/.test(e))); await t.close(); process.exit(0);
