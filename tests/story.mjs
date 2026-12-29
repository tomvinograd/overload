// The campaign on the screen, with real touches: every step of every chapter up to all three endings, failed tries, the choices, and what is kept.
// node tests/story.mjs port|small|land|desk start|mid|end|rest: chapters 1 to 4, 5 to 7, the three endings, or what is kept and what is missing.
import { open, wait, hands } from './lib.mjs'; import assert from 'node:assert'; import { plot, fill } from '../src/story.js'; import { WORDS } from '../src/talk.js';
const S = { desk: [1440, 810], land: [800, 360, 1], port: [393, 851, 1], small: [360, 640, 1] }, only = process.argv[2] || 'port', half = process.argv[3] || 'start';
const t = await open([S[only]], '?relay=ws://127.0.0.1:9'), p = t.pages[0], shot = n => p.screenshot({ path: `tests/out/story-${only}-${n}.png` }), h = await hands(p, only !== 'desk');
const screen = s => p.waitForFunction(s => document.body.dataset.screen === s, { timeout: 9000 }, s), text = q => p.$eval(q, e => e.innerText.replace(/\s+/g, ' ')), fits = [];
const page = async () => { await wait(60); const f = await p.evaluate(() => { const e = document.querySelector('#tale'), r = e.getBoundingClientRect(); return [e.scrollHeight - e.clientHeight, Math.round(r.top), Math.round(innerHeight - r.bottom)]; }); if (f[0] > 1 || f[1] < 0 || f[2] < 0) fits.push([await text('#taletext'), ...f]); };
const read = async n => { n ??= (await now()).pages.length; for (let i = 0; i < n; i++) { await page(); if (i < n - 1) await p.click('#talenext'); } };
const live = () => p.waitForFunction(() => overload.view.live, { polling: 30, timeout: 9000 });
const win = () => p.evaluate(() => { const e = overload.engine; e.nextSpawn = e.nextBreak = e.nextGold = 1e9; e.done = e.ch.goal - 1; for (const k of [...e.tasks]) e.drop(k); e.finish(e.make('knob', 'normal')); });
const saga = () => p.evaluate(() => JSON.parse(localStorage.ovStory)), now = async () => { const y = await saga(); return y.on ? { ...plot(y.on.at, y)[y.on.i], at: y.on.at, i: y.on.i } : null; }, went = [];
const moved = i => p.waitForFunction(i => { const o = JSON.parse(localStorage.ovStory).on; return !o || o.i !== i; }, { polling: 30, timeout: 9000 }, i), put = f => p.evaluate(f);
const still = on => p.evaluate(on => { const e = overload.flying.e; if (on) e.step = () => {}; else delete e.step; }, on);     // the rules wait while a picture is taken
const crash = async () => { for (let i = 0; i < 3; i++) { await put(() => { overload.flying.e.safe = 0; overload.flying.e.hurt('test'); }); await wait(120); } await screen('tale'); assert.match(await text('#tale'), /Try again/); await page(); };
// One flight by hand: its first words, its picture, and the arrival by the rules of the game.
const sail = async s => {
  await screen('flight'); await wait(700); const kind = await put(() => { const e = overload.flying.e; return e.mate ? 'dock' : e.sea ? 'wave' : 'rings'; }); assert((await text('#say')).length > 10); assert.equal(kind, { dock: 'dock', wave: 'wave' }[s.key] || 'rings'); await shot('sail-' + s.key);
  if (kind === 'rings') {
    await put(() => { overload.flying.e.safe = 1e9; }); assert.match(await text('#flown p'), /0\/\d rings/); await put(() => { const e = overload.flying.e; Object.assign(e.ring, e.ahead(0.6), { nx: e.f.x, ny: e.f.y, nz: e.f.z }); }); await wait(150); assert.match(await text('#flown p'), /1\/\d rings/);
    if (s.key === 2) { await crash(); await p.click('#talenext'); await wait(400); await crash(); assert.match(await text('#taleskip'), /Skip this flight/); await p.click('#talenext'); await wait(400); await put(() => { overload.flying.e.safe = 1e9; }); }
    if (s.key.startsWith?.('last')) await duties(s.key);
    await put(() => { const e = overload.flying.e, g = e.goal; e.gates = []; e.ring = null; g.x = 30; g.y = 20; g.z = -290; e.f = { x: 0, y: 0, z: -1 }; e.r = { x: 1, y: 0, z: 0 }; e.u = { x: 0, y: 1, z: 0 }; }); await wait(120); await shot('near-' + s.key);
  }
  if (kind === 'dock') { await put(() => { const e = overload.flying.e; e.z = 30; e.x = 6; e.y = 4; e.speed = 12; e.step = () => {}; }); await wait(150); await shot('dock-fast'); await still(false); await p.waitForFunction(() => overload.flying.e.lives === 2, { polling: 30, timeout: 9000 }); await put(() => { const e = overload.flying.e; e.set.spin = e.set.gust = e.gx = e.gy = 0; const d = e.doorAt(e.angle); e.vx = e.vy = 0; e.x = d.x; e.y = d.y; e.speed = 4; e.z = 12; e.step = () => {}; }); await wait(150); await shot('dock-near'); await still(false); }
  if (kind === 'wave') { await put(() => { const e = overload.flying.e; e.safe = 1e9; e.gap = 60; e.step = () => {}; }); await wait(250); await shot('wave-close'); await put(() => { const e = overload.flying.e; e.gap = 200; const c = Math.cos(2.9), n = Math.sin(2.9); e.f = { x: n, y: 0.1, z: -c }; e.r = { x: c, y: 0, z: n }; e.trim(); }); await wait(120); await shot('wave-back'); await still(false); await put(() => { const e = overload.flying.e; e.gap = 200; e.run = e.set.far + 50; }); }
  await p.waitForFunction(() => overload.flying?.e.arrived, { polling: 30, timeout: 9000 });
};
// Every kind of task in flight, with the buttons on the screen, and one that is missed.
const duties = async key => {
  const seen = []; for (let n = 0; n < 3; n++) {
    await put(() => { overload.flying.duty.next = 0; }); await p.waitForFunction(() => overload.flying.duty.task, { polling: 30, timeout: 3000 }); const k = await put(() => { const k = overload.flying.duty.task; k.left = k.total = 30; return k; }); await wait(80); await shot(key + '-' + k.kind); seen.push(k.kind);
    const box = await p.$eval('#duty', e => { const r = e.getBoundingClientRect(), d = document.querySelector('#dash').getBoundingClientRect(), b = [...e.querySelectorAll('button')].map(b => b.getBoundingClientRect()); return [r.left >= 0, r.right <= innerWidth, r.top > 60, r.bottom <= d.top + 1, b.every(q => q.width > 44 && q.height > 44)]; }); assert(box.every(Boolean), key + k.kind + box);
    const b = await p.$$('#dutypads button'), press = i => only === 'desk' ? b[i].click() : b[i].tap(); if (k.kind === 'seq') for (const i of k.want) await press(i); if (k.kind === 'pump') for (let i = 0; i < k.want; i++) await press(0); if (k.kind === 'flip') for (let i = 0; i < 4; i++) if ((k.now ^ k.want) >> i & 1) await press(i);
    await p.waitForFunction(n => overload.flying.duty.done === n, { timeout: 3000 }, n + 1); assert.equal(await p.$eval('#duty', e => e.hidden), true);
  }
  const l = await put(() => { const { e, duty: d } = overload.flying; d.give(); d.task.left = 0.01; return e.lives; }); await wait(120); assert.equal(await put(() => overload.flying.e.lives), l - 1); await put(() => { overload.flying.duty.next = 99; });
};
const words = async () => {
  await screen('talk'); let first = true; for (let n = 0; n < 12; n++) {
    await p.waitForFunction(() => document.body.dataset.screen !== 'talk' || !document.querySelector('#talkpads').inert, { timeout: 5000 }); if (await put(() => document.body.dataset.screen) !== 'talk') return; const at = await text('#talkstep'), ask = await text('#talkask'), y = await saga(), n0 = plot(y.on.at, y)[y.on.i].n, { TALKS } = await import('../src/talk.js'), [kind, w] = TALKS[n0][+at.split('/')[0] - 1];
    const f = await p.$eval('#talk', e => { const r = e.getBoundingClientRect(); return [e.scrollHeight - e.clientHeight, r.top]; }); if (f[0] > 1 || f[1] < 0) fits.push(['talk', kind, ...f]); await wait(kind === 'learn' ? 900 : 150); await shot(`talk${n0}-${kind}`);
    if (kind === 'say') assert.equal((await p.$$('#word .empty')).length, WORDS[w].length); if (kind === 'ask') { const no = await p.$$eval('#talkpads button', (l, w) => l.find(b => b.dataset.word !== w).dataset.word, w); if (first) { first = false; await p.click(`[data-word="${no}"]`); await wait(700); assert.equal(await text('#talkstep'), at); } await p.click(`[data-word="${w}"]`); } else for (const c of WORDS[w]) await p.click(`#talkpads [data-color="${c}"]`);
    await p.waitForFunction(at => document.body.dataset.screen !== 'talk' || document.querySelector('#talkstep').textContent !== at, { timeout: 5000 }, at); }
};
const byHand = async () => { // some tasks by hand, one at a time so that a slow computer does not lose
  for (let n = 0; n < 6; n++) { await p.waitForFunction(() => overload.engine.tasks.length, { polling: 30, timeout: 6000 }); const k = await p.evaluate(() => { const e = overload.engine, k = e.tasks[0]; for (const o of [...e.tasks]) { o.left = o.total = 60; if (o !== k) e.drop(o); } return { kind: k.kind, want: k.want, ctl: { ...e.ctl }, done: e.done }; }); await h.work(k.kind, k); await p.waitForFunction(d => overload.engine.done > d, { polling: 30, timeout: 4000 }, k.done); if (n === 1) await shot('say'); }
  assert.match(await text('#clock'), /Tasks ?\d+\/12/); await p.evaluate(() => { const e = overload.engine; e.lives = 1; const k = e.tasks[0] || e.make('knob', 'normal'); k.left = 0.01; }); await screen('tale'); assert.match(await text('#tale'), /Try again/); await page(); await shot('failed'); await p.click('#talenext'); await live(); assert.equal(await p.evaluate(() => overload.engine.ease), 1.3); };
// Goes on step by step until the stars of a chapter. picks: which button to take at each choice.
const go = async (picks = [], stars) => { for (;;) {
  const s = await now(); if (!s || s.do === 'stars') throw Error('stars were not shown'); went.push(s.at + ':' + s.do + (s.key || ''));
  if (s.do === 'sail') { await sail(s).catch(async e => { await shot('stuck'); throw Error(JSON.stringify(s) + await put(() => JSON.stringify({ on: document.body.dataset.screen, e: overload.flying && { t: overload.flying.e.t, lives: overload.flying.e.lives, over: overload.flying.e.over, goal: overload.flying.e.goal, gates: overload.flying.e.gates.length, z: overload.flying.e.z } })) + e.stack); }); await moved(s.i); } else if (s.do === 'talk') { await words(); await moved(s.i); } else if (s.do === 'tasks') { await live(); if (s.at === 0) await byHand(); if (s.at === 3) { await wait(700); assert.match(await text('#clock'), /Home \+\d+ years?/); } await win(); await moved(s.i); }
  else { await screen('tale'); assert.equal((await text('#talehead')).length > 5, true); await read(); if (s.do === 'tell') await p.click('#talenext'); else { await wait(300); if (s.do === 'end') assert.equal((await p.$$('#talepick button')).length, 3); await shot('pick-' + s.at + s.do); const b = await p.$$('#talepick button'), n = picks.shift(); assert(b[n], 'choice ' + n + ' of ' + b.length); await b[n].click(); } if (s.do === 'end') { await wait(100); assert((await saga()).end); } else await moved(s.i).catch(e => { throw Error('stuck at ' + JSON.stringify(s).slice(0, 200)); }); }
  if (!(await saga()).on) { await screen('tale'); await wait(300); await page(); assert.equal(await p.$eval('#talestars', e => e.hidden), false); const got = 3 - (await p.$$('#talestars .none')).length; if (stars) assert.equal(got, stars, await text('#tale')); return got; }
} };
const start = async y => { await p.evaluate(y => { localStorage.ovStory = JSON.stringify(y); }, y); await p.reload(); await p.waitForFunction('window.overload'); await p.click('#campaign'); await screen('choose'); await p.click('[data-saga=go]'); };
if (half === 'start') {
  await wait(400); await shot('menu'); console.log('menu scrolls:', await p.$eval('#menu', e => e.scrollHeight > e.clientHeight + 1)); await p.click('#campaign'); await screen('tale'); await wait(400); await shot('page1');
  for (let i = 0; i < 4; i++) { const n = await go(i === 3 ? [0] : [], [2, 3, 1, 3][i]); await shot('stars' + (i + 1)); if (i === 0) assert.match(await text('#tale'), /Lives lost: 1/); if (i < 3) await p.click('#talenext'); }
  let y = await saga(); assert.equal(y.records, true); assert(y.y4 >= 12); assert.equal(y.at, 4); assert.equal(y.sum, 9);
  // closed in the middle of a flight, and opened again: the pages before that flight, and nothing lost
  await p.click('#talenext'); await read(); await p.click('#talenext'); await screen('flight'); await p.reload(); await p.waitForFunction('window.overload'); await p.click('#campaign'); assert.match(await text('#choose'), /Chapter 5.*9 of 21|9 of 21.*Chapter 5/); await wait(200); await shot('goon'); await p.click('[data-saga=go]'); await screen('tale'); assert.equal((await now()).i, 0);
} else if (half === 'mid') {
  await start({ at: 4, trip: 4, y4: 14, records: true, stars: { 0: 2, 1: 2, 2: 2, 3: 3 } }); assert.equal((await now()).i, 1 + 1);
  await go(); await p.click('#talenext'); await go([0], 3); await p.click('#talenext'); const seen = went.length; { const s = await now(); assert.equal(s.at, 6); } await go([1]); const y = await saga(); assert.equal(y.fuel, true); assert.equal(y.word, 'free'); assert(y.sum >= 12);
} else if (half === 'end') {
  await start({ at: 7, y4: 14, y7: 30, records: true, fuel: true, word: 'coming', stars: { 0: 3, 1: 3, 2: 3, 3: 3 } }); let y;
  for (const [n, end] of [[2, 'both'], [0, 'home'], [1, 'friend']]) { await go([n]); await shot('stars-' + end); y = await saga(); assert(y.ends.includes(end)); if (end !== 'friend') { assert.match(await text('#taleskip'), /differently/); await p.click('#taleskip'); } }
  assert.match(await text('#taleskip'), /^$/); await p.click('#talenext'); await screen('menu');
} else {
  await start({ at: 7, ends: ['home', 'friend', 'both'], stars: { 0: 3 } }); await p.click('#talenext'); await p.reload(); await p.waitForFunction('window.overload'); await p.click('#campaign'); await screen('choose'); assert.match(await text('#choose'), /3 of 3 endings/); await p.click('[data-saga=list]'); await wait(200); assert.equal((await p.$$('#choices button')).length, 8); await shot('chapters');
  await p.click('[data-chapter="1"]'); await p.click('#taleskip'); await live(); await p.click('#stop'); await screen('menu');
  // without the right choices there are two endings, and the end tells what is missing; no Boost after the fuel was shared
  await start({ at: 7, y4: 14, stars: {}, records: true }); await read(); assert.equal((await p.$$('#talepick button')).length, 2); await p.evaluate(() => { localStorage.ovStory = JSON.stringify({ at: 7, end: 'home', on: { at: 7, i: 6, lost: 0, missed: 0, skipped: 0 }, stars: {}, records: true, y4: 14 }); }); await p.reload(); await p.waitForFunction('window.overload'); await p.click('#campaign'); await p.click('[data-saga=go]'); let last = ''; for (let i = 0; i < 9 && !(await p.$eval('#talenext', e => e.textContent !== 'Next')); i++) { last += await text('#tale'); await p.click('#talenext'); await wait(60); if (/one more ending/.test(await text('#tale'))) { last = await text('#tale'); await shot('hint'); break; } } assert.match(last, /fuel for Knock.*12 stars/);
}
console.log(only, half, 'campaign ok:', went.length, 'steps; pages that do not fit:', fits, 'errors', t.errors.filter(e => !/WebSocket/.test(e))); await t.close(); if (fits.length || t.errors.some(e => !/WebSocket/.test(e))) process.exit(1);
