import { CHAPTERS, CHOICE, ENDS, TRIPS, fill } from './story.js';
import { Engine, Practice, Story, LESSONS, Bot, ATTACKS, PARTS, LIVES, LEVEL_NAMES, DEFAULT_ATTACK, pace } from './engine.js';
import { Cockpit, SEQ, SOCKETS, HULLS } from './cockpit.js';
import { Flight, HULL, push } from './flight.js';
import { Sky, horizon, radar } from './sky.js';
import { Room, RELAYS } from './net.js';
import { sfx, wake, mute, isMuted, engineHum, buzz } from './audio.js';

const $ = id => document.getElementById(id), body = document.body, PAPER = '#fff3d6', GOLD = '#ffc21a';
// Two colors, two meanings. MUST: a miss costs a life, also when a rival sent it. BONUS: optional, and doing it sends an attack.
const MUST = '#ff3420', BONUS = '#2fc4ff';
const store = { get(k) { try { return localStorage['ov' + k]; } catch { return null; } }, set(k, v) { try { localStorage['ov' + k] = v; } catch { /* storage blocked */ } } };
const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const params = new URLSearchParams(location.search);
const SEATS = 8, REST = 15;     // REST: seconds in a break, less when everyone has picked
// Another relay can be given in the address, for a private server or for tests.
const relays = params.get('relay') ? [params.get('relay')] : RELAYS;

let flying = null, sky = null, engine = null, room = null, round = null, last = 0, cards = new Map(), nextBeat = 0, nextTick = 0;

await Promise.all([document.fonts.load('700 40px Karantina', 'A1'), document.fonts.load('500 16px Rubik', 'A1'), document.fonts.load('800 16px Rubik', 'A1')]).catch(() => {});
let view;
try {
  view = new Cockpit($('view'), {
    hold(c, on) { if (!engine) return; if (c === 'part') { sfx.grab(); buzz(10); return; } if (on) engine.choose?.(c); engine.hold(c, on); if (c === 'button') { on ? sfx.thump() : sfx.click(); if (on) buzz(12); } },
    set(c, v) { if (engine?.set(c, v)) { sfx.click(); buzz(8); } },
    toggle(i) { engine?.choose?.('switches'); engine?.toggle(i); sfx.click(); buzz(10); },
    turn(d) { const e = engine; if (!e) return; const a = Math.floor(view.wheelTurn * 1.6); if (a !== view.notch) { view.notch = a; sfx.click(); } e.turn(d); },
    color(i) { engine?.choose?.('seq'); sfx.color(i); buzz(10); engine?.color(i); },
    rock() { sfx.laser(); buzz(20); engine?.rock(); },
    attach(k) { sfx.clunk(); engine?.attach(k); },
    sky: aimAt,
  });
} catch (e) { document.querySelector('#menu .lead').textContent = 'This browser cannot show 3D (WebGL), so the game cannot run here.'; throw e; }

const show = s => { if (s !== 'flight' && s !== 'landed') endFlight(); body.dataset.screen = s; sill(); if (s === 'menu') { view.place(); openHall(); checkVersion(); } };
function sill() { if (flying) return flightSize(); const y = (1 - view.limit) / 2 * innerHeight; body.style.setProperty('--sill', y + 'px'); room4rocks(); }
function room4rocks() {
  const h = innerHeight, b = body.dataset.screen === 'play' ? Math.max(62, $('cards').getBoundingClientRect().bottom, $('tip').getBoundingClientRect().bottom) : 0, names = $('rivals').classList.contains('many') ? $('rivals').offsetHeight : 0, bottom = (1 - view.limit) / 2 * h - names;
  body.style.setProperty('--cards', b + 'px'); body.style.setProperty('--mid', (b + bottom) / 2 + 'px'); view.top = Math.min(0.88, 1 - b / h * 2);
  view.left = $('stop').offsetWidth ? $('stop').getBoundingClientRect().right / innerWidth * 2 - 1 : -1;
  // Many names and many cards: the names fade, so what flies behind them can be seen.
  const thin = names > 0 && bottom - b < 44; $('rivals').classList.toggle('thin', thin); view.floor = thin ? 0 : names / h * 2;
}
addEventListener('resize', sill);
function note(text, kind) { const n = $('note'); n.textContent = text; n.className = ''; void n.offsetWidth; n.className = 'show ' + kind; }
function flash(color, a) { const f = $('flash'); f.style.background = color; f.animate([{ opacity: a }, { opacity: 0 }], { duration: 450 }); }

// ---- task cards ----
const NAME = { knob: 'Power', throttle: 'Thrust', slider: 'Radio', switches: 'Switch', seq: 'Colors', wheel: 'Valve', mash: 'Pump', hold: 'Pump', plug: 'Cable', rocks: 'Rocks' };
const HOW = { knob: 'turn to', throttle: 'push to', slider: 'slide to', switches: 'set to', seq: 'press in order', wheel: 'spin', mash: 'hit', hold: 'hold down', plug: 'plug into', rocks: 'shoot' };
const VERB = { knob: 'Turn power to', throttle: 'Push thrust to', slider: 'Slide radio to', switches: 'Set switches', seq: 'Press colors', wheel: 'Spin the valve', mash: 'Hit the pump', hold: 'Hold the pump', plug: 'Plug cable into', rocks: 'Shoot asteroids' };
function addCard(k) {
  const c = el('div', `card ${k.source === 'gold' ? 'bonus' : 'must'}`), s = el('small', '', NAME[k.kind]), w = el('div', 'want'), bar = el('div', 'bar'), i = el('i');
  const em = el('em'), how = k.source === 'gold' ? (round.story ? '+ help' : '+ attack') : HOW[k.kind]; s.append(em);
  if (k.kind === 'switches') { const g = el('div', 'sw'); for (let n = 0; n < 4; n++) g.append(el('i', k.want >> n & 1 ? 'on' : '')); w.append(g); }
  else if (k.kind === 'seq') { w.classList.add('dots'); if (k.want.length > 3) c.classList.add('busy'); for (const q of k.want) { const d = el('span', 'dot', SEQ[q].mark); d.style.background = SEQ[q].css; w.append(d); } }
  else if (k.kind === 'plug') w.textContent = SOCKETS[k.want];
  else if (typeof k.want === 'number') w.textContent = k.want;
  bar.append(i); c.append(el('span', 'sign'), s, w, bar); $('cards').append(c); cards.set(k, { c, w, i, em, how }); room4rocks();
}
function dropCard(k, how) { const q = cards.get(k); if (!q) return; cards.delete(k); q.c.classList.add(how); setTimeout(() => { q.c.remove(); room4rocks(); }, how === 'ok' ? 260 : 230); }
function paintCards() {
  for (const p of engine.broken.values()) { const k = engine.busy(p.control); p.color = !k ? null : k.source === 'gold' ? BONUS : MUST; }
  for (const [k, q] of cards) {
    const u = Math.max(0, k.left / k.total), late = k.source !== 'gold' && !k.free && k.left < 2.6; q.i.style.transform = `scaleX(${u})`; q.c.classList.toggle('late', late);
    const how = engine.broken.has(k.control) ? 'repair first' : q.how; if (how !== q.said) q.em.textContent = q.said = how;
    let t = null;
    if (k.kind === 'mash' || k.kind === 'rocks') t = '×' + (k.want - k.prog);
    if (k.kind === 'wheel') t = '×' + Math.max(0, k.want - Math.abs(k.prog)).toFixed(1);
    if (k.kind === 'hold') { t = Math.max(0, k.want - k.prog).toFixed(1) + 's'; q.w.classList.add('sm'); }
    if (t !== null && t !== q.t) q.w.textContent = q.t = t;
    if (k.kind === 'seq' && q.t !== k.prog) { q.t = k.prog; [...q.w.children].forEach((d, n) => d.classList.toggle('hit', n < k.prog)); }
    view.ring(k.control, k.source === 'gold' ? BONUS : late && performance.now() % 260 < 130 ? '#ffffff' : MUST);
  }
}

// ---- a round ----
function begin(rivals, opts) {
  if (round) stopRound();
  endRest(); wake(); engineHum(0.5);
  round = { rivals: new Map(rivals.map(r => [r.id, { ...r, alive: true, lives: LIVES, t: 0, n: 0, u: 1, sent: 0, ready: 0 }])), color: PAPER, ...opts, count: 3.4, over: false, death: 0, target: null };
  view.place(opts.story?.place); $('stop').textContent = opts.story ? 'Leave' : 'Finish'; if (opts.story) body.dataset.story = '';
  engine = opts.story ? new Story(opts.story, opts.ease, event) : opts.practice ? new Practice(opts.practice, event) : new Engine(event); if (opts.practice) { body.dataset.practice = opts.practice; round.count = 0.5; } view.setRivals(opts.story?.ship ? [{ id: 'knock', color: '#45c4b0' }] : [...round.rivals.values()]); view.off = false; view.fx = {}; view.danger = 0; body.classList.remove('dead', 'glitch'); $('fog').className = '';
  $('cards').replaceChildren(); cards.clear(); view.clear(); $('cracks').replaceChildren(); $('cracks').style.opacity = ''; paintLives(); paintRivals(); paintClock(); paintTip(); show('play'); last = performance.now();
  try { navigator.wakeLock?.request('screen').then(l => { round ? round.lock = l : l.release(); }, () => {}); } catch { /* not supported */ }
}
function stopRound() { endRest(); delete body.dataset.practice; delete body.dataset.story; $('say').className = ''; view.release(); view.live = false; view.clear(); round?.lock?.release().catch(() => {}); round = null; engine = null; $('count').textContent = ''; engineHum(0); view.fx = {}; view.danger = 0; view.speed = 14; body.classList.remove('glitch'); $('fog').className = ''; }

function event(type, k) {
  if (type === 'break') { view.addPart(k); view.shake = Math.max(view.shake, 0.6); sfx.snap(); buzz(30); }
  if (type === 'fixed') view.dropPart(k, true);
  if (type === 'task') { addCard(k); if (k.control === 'rocks') view.addRocks(k); k.source === 'gold' ? sfx.gold() : k.source === 'normal' && sfx.task(); }
  if (type === 'done' || type === 'gone') { dropCard(k, type === 'done' ? 'ok' : 'lost'); view.ring(k.control); if (k.control === 'rocks') view.dropRocks(k); }
  if (type === 'done') { sfx.done(); buzz(25); if (k.source === 'gold' && !round.story) attack(k.attack); }
  if (type === 'gift') { sfx.gold(); paintLives(); note(k ? 'A life back' : 'More time', 'good'); }
  if (type === 'beat') say(k[1], k[2]);
  if (type === 'arrived') arrived();
  if (type === 'wrong') { sfx.wrong(); cards.get(k)?.c.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 160 }); }
  if (type === 'fx') { view.fx[k] = true; if (k === 'fog') $('fog').className = 'on'; if (k === 'glitch') body.classList.add('glitch'); }
  if (type === 'fxend') { delete view.fx[k]; if (k === 'fog') $('fog').className = ''; if (k === 'glitch') body.classList.remove('glitch'); }
  if (['task', 'chosen', 'break', 'fixed'].includes(type)) paintTip();
  if (type === 'chosen') for (const c in view.rings) view.ring(c);
  if (type === 'slip') { sfx.wrong(); buzz([60, 40, 60]); flash(MUST, 0.35); note('Too late', 'bad'); }
  if (type === 'learned') { const q = round; view.release(); view.live = false; setTimeout(() => round === q && report(), 800); }
  if (type === 'rest') startRest();
  if (type === 'hurt') hurt();
  if (type === 'dead') die(k);
}
// ---- the break between rounds ----
// One question at a time: how hard, then which attack, then only what was picked. The attack is final: when all have picked, the round starts.
const POWER = ['Weak attack', 'Strong attack', 'Brutal attack'];
const ICON = {
  jam: '<path d="M12 21V11M8 21h8"/><circle cx="12" cy="9" r="1.6"/><path d="M8.2 12.4a5 5 0 010-6.8M15.8 5.6a5 5 0 010 6.8M5.2 15a9 9 0 010-12M18.8 3a9 9 0 010 12"/>',
  surge: '<path d="M13.5 2L5 13.5h6L10 22l9-12h-6.5z"/>',
  rocks: '<path d="M4 13l2.5-6 6-2.5 5 4-.5 6-5 4.500-6-1z"/><path d="M9 9.500l3 1.500M19 17.500l2 .5-.5 2.500-2.500-.5z"/>',
  virus: '<circle cx="12" cy="12" r="5"/><path d="M12 7V3M12 21v-4M7 12H3M21 12h-4M8.500 8.500L5.500 5.500M18.500 18.500l-3-3M15.500 8.500l3-3M5.500 18.500l3-3"/>',
  leak: '<path d="M3 20h18M7 16c-2-2.500 2-4 0-6.500s1.500-3.500 0-5.500M12 16c-2-2.500 2-4 0-6.500s1.500-3.500 0-5.500M17 16c-2-2.500 2-4 0-6.500s1.500-3.500 0-5.500"/>',
  breach: '<path d="M4 4h16v16H4z"/><path d="M12.500 4L10 9l4 3-4.500 3.500L12 20"/>',
  blackout: '<path d="M9 17c0-2.500-3-3.500-3-7.500a6 6 0 0112 0c0 4-3 5-3 7.500zM10 21h4M3 3l18 18"/>',
  meltdown: '<path d="M12 2c1 4 6 6 6 11.500a6 6 0 01-12 0c0-2.500 1.500-3.500 2-5.500 1.500 1 2 2 2 3 1.500-2 2.500-5 2-9z"/>',
  breakup: '<path d="M10 3H3v13l3.500-3L9 16l-1.500-6zM14 21h7V8l-3.500 3L15 8l1.500 6z"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
const bars = n => '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + [0, 1, 2].map(i => `<rect x="${2 + i * 7.5}" y="${15 - i * 6}" width="5" height="${7 + i * 6}" rx="1.200"${i < n ? '' : ' opacity=".22"'}/>`).join('') + '</svg>';
function option(svg, name, text, act) { const b = el('button', 'option'); b.innerHTML = svg; const d = el('span', '', name); d.append(el('small', '', text)); b.append(d); b.onclick = act; return b; }
function paintPick() {
  const { hard, pick } = round, box = $('picks'), step = pick ? 3 : hard ? 2 : 1; round.stepAt = performance.now();
  $('resttitle').textContent = ['How hard?', 'Your attack', 'Ready'][step - 1];
  $('restwhy').textContent = ['Blue tasks come next round. Each one you finish attacks a rival. Skipping them costs nothing.', 'Pick what hits a rival each time you finish a blue task.', ''][step - 1];
  if (step === 1) box.replaceChildren(...LEVEL_NAMES.map((n, i) => { const b = option(bars(i + 1), n + ' tasks', POWER[i], () => chooseLevel(i + 1)); b.dataset.hard = i + 1; return b; }));
  if (step === 2) box.replaceChildren(...Object.keys(ATTACKS).filter(k => ATTACKS[k].level === hard).map(k => { const b = option(icon(k), ATTACKS[k].name, ATTACKS[k].hint, () => choose(k)); b.dataset.pick = k; return b; }));
  if (step === 3) { const d = el('div', 'picked'); d.innerHTML = icon(pick); d.append(el('b', '', ATTACKS[pick].name), el('span', '', LEVEL_NAMES[hard - 1] + ' tasks')); box.replaceChildren(d); }
  $('restback').style.visibility = step === 2 ? '' : 'hidden';
}
// Fingers are still busy with the console when the break comes, and a double tap must not answer the next question.
const tooSoon = () => !round || !engine?.resting || round.over || performance.now() - round.stepAt < (round.hard ? 250 : 450);
function chooseLevel(n) { if (tooSoon()) return; round.hard = n; paintPick(); sfx.click(); buzz(12); }
$('restback').onclick = () => { if (tooSoon() || round.pick) return; round.hard = 0; paintPick(); sfx.click(); };
function startRest() {
  view.release(); view.live = false; view.danger = 0; view.speed = 150; round.rest = REST; round.pick = null; round.hard = 0; round.said = '';
  if (round.bot) { round.bot.rest(); round.rivals.get('bot').ready = 1e9; }
  paintPick(); body.dataset.rest = ''; $('rest').scrollTop = 0; sfx.rest(); buzz(60);
}
function endRest() { delete body.dataset.rest; }
function choose(key) {
  if (tooSoon() || round.pick) return;
  round.pick = key; paintPick(); sfx.gold(); buzz(15);
  if (!round.bot) room?.send('rdy', { r: round.id, w: engine.round + 1 }, true);
}
// What is sent if the time runs out now.
const fallback = () => round.pick || (round.hard ? Object.keys(ATTACKS).find(k => ATTACKS[k].level === round.hard) : round.plan || DEFAULT_ATTACK);
const choosing = () => [...round.rivals.values()].filter(r => r.alive && r.ready <= engine.round);
function restTick(dt) {
  if (round.pick && !choosing().length) round.rest = Math.min(round.rest, 1.5);
  if ((round.rest -= dt) > 0) return;
  round.plan = fallback(); endRest(); engine.next(round.plan); round.bot?.next(); view.live = true; note('Round ' + engine.round, 'good'); sfx.round();
}
function paintRest() {
  const left = Math.max(0, round.rest); $('restleft').style.transform = `scaleX(${left / REST})`;
  const slow = choosing().map(r => called(r.name)), sec = String(Math.ceil(left)); if ($('restsec').textContent !== sec) $('restsec').textContent = sec;
  const say = !round.pick ? (left < 5 ? `Time is almost up: ${ATTACKS[fallback()].name}` : '') : slow.length ? `Waiting for ${slow.length > 2 ? slow.length + ' pilots' : slow.join(' and ')}` : 'Here we go';
  if (say !== round.said) $('restnote').textContent = round.said = say;
}
function paintClock() {
  const e = engine; if (round.story) { const y = e.years(), a = round.story.rate ? `Home +${y} year${y === 1 ? '' : 's'}` : 'Tasks', b = `${Math.min(e.done, e.ch.goal)}/${e.ch.goal}`; if ($('roundno').textContent !== a) $('roundno').textContent = a; if ($('left').textContent !== b) $('left').textContent = b; return; }
  const learn = e.mode === 'learn', a = learn ? 'Task' : e.mode ? 'In a row' : 'Round ' + e.round, b = learn ? `${Math.min(LESSONS.length, (e.step >> 1) + 1)}/${LESSONS.length}` : String(e.mode ? e.row : Math.max(0, Math.min(99, Math.ceil(e.roundLeft))));
  if ($('roundno').textContent !== a) $('roundno').textContent = a; if ($('left').textContent !== b) $('left').textContent = b;
}

// The rival picked by hand, or else one of those who got the fewest attacks from me.
function aim() { const up = [...round.rivals.values()].filter(r => r.alive), least = Math.min(...up.map(r => r.sent)), few = up.filter(r => r.sent === least); return up.find(r => r.id === round.target) || few[Math.floor(Math.random() * few.length)]; }
// A press in the window that met no rock and no part: maybe it was on a rival's name.
function aimAt(x, y) {
  if (engine?.mode) { engine.choose('rocks'); return false; }
  if (!round || round.rivals.size < 2) return false;
  for (const r of round.rivals.values()) { const b = r.chip.getBoundingClientRect(); if (r.alive && b.width && x >= b.left - 3 && x <= b.right + 3 && y >= b.top - 2 && y <= b.bottom + 2) { round.target = round.target === r.id ? null : r.id; paintRivals(); sfx.click(); return true; } }
  return false;
}
function attack(kind) {
  const r = aim(); if (!r) return;
  r.sent++; sfx.send(); note(ATTACKS[kind].name + (round.rivals.size > 1 ? ' to ' + r.name : ' sent'), 'good'); view.launch(r.id, false);
  if (round.bot) { const b = round.bot; setTimeout(() => b.attacked(kind), 500); } else room?.send('atk', { r: round.id, to: r.id, a: kind }, true);
}
function hit(kind, from) {
  if (!round || round.over || !engine || engine.dead || !Object.hasOwn(ATTACKS, kind)) return;
  const e = engine; if (e.resting) { e.attacked(kind, from.name); return; }      // it waits for the next round
  sfx.incoming(); buzz([40, 40, 80]); note(ATTACKS[kind].name + '!', 'bad');
  view.launch(from.id, true);
  // By the clock, not by the animation: a hidden tab draws nothing.
  setTimeout(() => { if (engine !== e || e.dead || round.over) return; if (!e.resting) { view.shake = 1; flash(PAPER, 0.4); } e.attacked(kind, from.name); }, 500);
}
function hearts(n) { const f = document.createDocumentFragment(); for (let i = 0; i < LIVES; i++) f.append(el('i', i < n ? '' : 'gone')); return f; }
function paintLives() { $('lives').replaceChildren(hearts(engine.lives)); $('lives').setAttribute('aria-label', engine.lives + ' lives left'); }
function hurt() {
  paintLives(); $('lives').children[engine.lives].classList.add('now'); view.shake = 1.5; sfx.hurt(); buzz([120, 50, 120]); flash(MUST, 0.6); crack(0.4);
  note(engine.lives === 1 ? 'Last life' : engine.lives + ' lives left', 'bad'); tell();
}
function tell() { if (round.bot || round.practice || round.story) return; const l = engine.load(); round.say = performance.now() + 500; room?.send('st', { r: round.id, n: l.n, u: +l.u.toFixed(2), l: engine.lives, t: +engine.t.toFixed(1), w: engine.round }); }
function die(k) {
  paintLives(); round.death = engine.t; round.killer = k; view.release(); view.live = false; view.fx = {}; $('fog').className = ''; body.classList.remove('glitch'); view.shake = 2.2; view.off = true; view.danger = 0; view.speed = 3; sfx.boom(); buzz([200, 60, 300]); flash('#fff', 0.95); $('cracks').replaceChildren(); crack(0.85); body.classList.add('dead'); engineHum(0);
  if (!round.bot) room?.send('dead', { r: round.id, t: engine.t }, true);
  if (round.story) return failed();
  settle();
}
function crack(strong) {
  const s = $('cracks'), w = innerWidth, h = innerHeight, cx = w * (0.35 + Math.random() * 0.3), cy = h * 0.25; s.setAttribute('viewBox', `0 0 ${w} ${h}`); let d = '';
  for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + Math.random() * 0.3, x = cx, y = cy; d += `M${x} ${y}`; for (let j = 0; j < 7; j++) { a += (Math.random() - 0.5) * 0.7; const l = (0.03 + Math.random() * 0.07) * Math.max(w, h); x += Math.cos(a) * l; y += Math.sin(a) * l; d += `L${x.toFixed()} ${y.toFixed()}`; } }
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); p.style.opacity = strong; s.append(p);
}
function rivalDead(id, t, gone) {
  const r = round?.rivals.get(id); if (!r || !r.alive || round.over) return;
  r.alive = false; r.lives = 0; r.t = t; r.gone = gone; if (round.target === id) round.target = null; view.blowShip(id); sfx.boom(); paintRivals(); if (!engine.dead) { const n = [...round.rivals.values()].filter(x => x.alive).length + 1; note(`${r.name} is out` + (n > 1 && round.rivals.size > 1 ? `, ${n} left` : ''), 'good'); } settle();
}
function settle() {
  const up = [...round.rivals.values()].filter(r => r.alive).length, me = !engine.dead, q = round;
  if (up + (me ? 1 : 0) > 1) { if (!me) setTimeout(() => round === q && !q.over && result(false), 1700); return; }
  // Last one flying. If I fell too, wait a moment: the other may have fallen first.
  if (me) { round.over = true; endRest(); view.release(); view.live = false; setTimeout(() => round === q && result(true), 1300); } else setTimeout(() => { if (round === q && !q.over) { q.over = true; result(true); } }, 1700);
}
function ranks(final) {
  const q = round, rows = [{ id: room?.id || '', name: 'You', me: true, color: q.color, alive: !engine.dead, t: engine.t }, ...q.rivals.values()].sort((a, b) => b.alive - a.alive || (a.alive ? b.lives - a.lives : b.t - a.t) || (a.id < b.id ? -1 : 1));
  $('ranks').classList.toggle('many', rows.length > 4);
  $('ranks').replaceChildren(...rows.map((r, i) => { const li = el('li', final && !i ? 'first' : ''), dot = el('i'); dot.style.background = r.color; const b = el('b', '', r.name); b.dir = 'auto'; const s = el('span', r.alive && !final ? 'hearts' : ''); if (r.alive && !final) s.append(hearts(r.lives)); else s.textContent = time(r.me ? engine.t : r.alive ? r.seenT ?? engine.t : r.t); li.append(dot, b, s); return li; }));
  return rows;
}
const nth = n => n + (['th', 'st', 'nd', 'rd'][n > 3 ? 0 : n]);
function result(final) {
  endRest();
  const q = round, rows = ranks(final), won = final && rows[0].me;
  const best = Math.max(+store.get('Best') || 0, engine.t); store.set('Best', best);
  $('result').className = 'sheet ' + (won ? 'won' : 'lost'); $('verdict').textContent = won ? 'You win' : 'You are out';
  const gone = won && [...q.rivals.values()].every(r => r.gone);
  const k = q.killer, last = k && `Last life lost: ${VERB[k.kind].toLowerCase()}${{ knob: 1, throttle: 1, slider: 1 }[k.kind] ? ' ' + k.want : k.kind === 'plug' ? ' ' + SOCKETS[k.want] : ''}.`;
  $('why').textContent = k ? (rows.length > 2 ? `You came ${nth(rows.findIndex(r => r.me) + 1)} of ${rows.length}. ` : '') + last + (final ? '' : ' The others fly on until one is left.') : gone ? (q.rivals.size > 1 ? 'The others lost the connection.' : 'Your rival lost the connection.') : won ? 'You flew longer than everyone else.' : '';
  $('s-done').textContent = engine.done; $('s-sent').textContent = engine.sent; $('s-best').textContent = time(best);
  if (!q.shown) { q.shown = true; won ? sfx.win() : sfx.lose(); if (room) { room.playing = false; room.hello(); } }
  if (final) { q.over = true; q.ended = true; engineHum(0); round.lock?.release().catch(() => {}); }
  body.classList.remove('dead', 'glitch'); $('fog').className = ''; view.fx = {}; view.danger = 0; $('cards').replaceChildren(); cards.clear(); view.clear(); for (const c in view.rings) view.ring(c);
  show('result'); lobby();
}
function paintRivals() {
  const all = [...round.rivals.values()], many = all.length > 2, box = $('rivals'); box.classList.toggle('many', many);
  box.replaceChildren(...all.map(r => {
    const b = r.chip = el('div', 'rival'), dot = el('i'); dot.style.background = r.color; const n = el('b', '', r.name); n.dir = 'auto'; const h = el('span', 'hearts'); h.append(hearts(r.lives)); r.bar = el('u'); b.append(dot, n, h, r.bar);
    b.classList.toggle('out', !r.alive); b.hidden = many && !r.alive; b.classList.toggle('aim', round.target === r.id && r.alive); return b;
  }));
  all.forEach(paintLoad); room4rocks();
}
function paintLoad(r) { r.bar.style.setProperty('--u', r.n ? r.u : 1); r.bar.style.setProperty('--c', r.n && r.u < 0.3 ? '#ff4a2e' : '#7fe0a8'); }
function rivalLoad(r, n, u, lives) {
  r.n = n; r.u = u;
  if (lives < r.lives) { r.lives = Math.max(1, lives); view.hurtShip(r.id); if (r.chip) paintRivals(); r.chip?.animate([{ background: '#ff4a2e' }, {}], { duration: 700 }); if (body.dataset.screen === 'result' && !round.ended) ranks(false); }
  if (r.chip) paintLoad(r);
}

// ---- time ----
function step(now) {
  let dt = Math.max(0, (now - last) / 1000); last = now;
  if (!round) return dt;
  // Practice waits while the game is not on the screen.
  if (round.practice || round.story) dt = document.hidden ? 0 : Math.min(dt, 0.25);
  if (round.count > 0) {
    const a = Math.ceil(round.count - 0.4); round.count -= dt; const b = Math.ceil(round.count - 0.4);
    if (a !== b || !$('count').textContent) { $('count').textContent = b > 0 ? b : 'Go'; sfx.count(b <= 0); }
    if (round.count <= 0.4 && !view.live && !engine.dead) { view.live = true; round.count = 0; setTimeout(() => $('count').textContent = '', 450); }
    return dt;
  }
  // After a pause (a phone call, another tab) the missed time still counts, in small steps.
  for (let left = Math.min(dt, 60); left > 0 && round && !round.ended; left -= 0.05) {
    const d = Math.min(0.05, left);
    if (engine.resting) { if (!round.over) restTick(d); continue; }
    if (!engine.dead && !round.over) engine.tick(d);
    if (round?.bot && !round.over && !engine.resting) round.bot.tick(d);
  }
  if (!round || !engine) return dt;
  if (engine.resting && !round.over) paintRest();
  else if (!engine.dead && !round.over) {
    paintClock(); view.speed = 14 + 55 * (1 - Math.exp(-engine.t / 60));
    let least = 9; for (const k of engine.tasks) if (k.source !== 'gold' && !k.free) least = Math.min(least, k.left);
    view.danger = least < 2.6 ? 1 - least / 2.6 * 0.6 : 0;
    if (least < 2.6 && now > nextTick) { sfx.tick(least < 1.2); nextTick = now + (least < 1.2 ? 130 : 260); }
    if (now > nextBeat) { sfx.beat(0.3); nextBeat = now + 60000 / (92 + 90 * (1 - pace(engine.t).mult)); }
    if (round.bot && now > (round.say || 0)) { round.say = now + 250; const l = round.bot.load(); rivalLoad(round.rivals.get('bot'), l.n, l.u, round.bot.lives || 1); }
    if (!round.bot && now > (round.say || 0)) tell();
  }
  return dt;
}
function frame(now) { requestAnimationFrame(frame); const dt = step(now); if (flying) return flightFrame(Math.min(dt, 0.1), now); if (round) paintCards(); if (engine?.mode === 'one' && !engine.only) for (const c in view.rings) view.ring(c, now % 900 < 550 ? GOLD : undefined); view.draw(Math.min(dt, 0.1), engine?.ctl); }
// Hidden tabs get no frames; keep the clock honest anyway.
setInterval(() => { if (document.hidden && round) step(performance.now()); }, 500);

let level = 'normal';
function solo(l) {
  closeHall();
  level = l; const names = { easy: 'Rookie', normal: 'Pilot', hard: 'Ace' };
  const bot = new Bot(l, (t, x) => { if (!round || round.bot !== bot) return; const r = round.rivals.get('bot'); if (t === 'attack') hit(x, r); if (t === 'dead') rivalDead('bot', x); });
  begin([{ id: 'bot', name: names[l], color: HULLS[0] }], { bot });
}

// ---- alone: practice, or the computer ----
const DRAW = {
  learn: '<path d="M12 6.500C10 5 7 4.500 3 4.500v13c4 0 7 .5 9 2 2-1.500 5-2 9-2v-13c-4 0-7 .5-9 2zM12 6.500v13"/>',
  one: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', home: '<path d="M3 11.500L12 4l9 7.500M6 10v10h12V10"/>', friend: '<path d="M12 20C6 15.500 3 12.500 3 9a4.500 4.500 0 019-1 4.500 4.500 0 019 1c0 3.500-3 6.500-9 11z"/>',
  all: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
};
const drawn = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DRAW[k]}</svg>`;
function ask(title, why, key, options) {
  $('choosetitle').textContent = title; $('choosewhy').textContent = why;
  $('choices').replaceChildren(...options.map(([value, svg, name, text, act]) => { const b = option(svg, name, text, () => { full(); act(value); }); b.dataset[key] = value; return b; }));
  show('choose'); $('choose').scrollTop = 0;
}
const askPractice = () => ask('Practice', 'No rival here, and a miss costs nothing.', 'mode', [
  ['learn', drawn('learn'), 'Learn the tasks', 'First without a timer', practice],
  ['one', drawn('one'), 'One task', 'You pick it in the cockpit', practice],
  ['all', drawn('all'), 'All together', 'A flight that never ends', practice]]);
const askLevel = () => ask('Your rival', 'You fly against the computer.', 'level', [
  ['easy', bars(1), 'Easy', 'Rookie takes it slow', solo], ['normal', bars(2), 'Normal', 'Pilot keeps up with you', solo], ['hard', bars(3), 'Hard', 'Ace hardly ever misses', solo]]);
function practice(mode) { closeHall(); begin([], { practice: mode }); }
const TIP = {
  knob: k => `Turn the power knob to ${k.want}`, throttle: k => `Move the thrust lever to ${k.want}`, slider: k => `Slide the radio to ${k.want}`, switches: () => 'Set the switches like on the card',
  seq: () => 'Press the colors in this order', wheel: k => `Spin the valve ${k.want} times`, mash: k => `Hit the pump ${k.want} times`, hold: () => 'Hold the pump down until it is done', plug: k => `Drag the cable to ${SOCKETS[k.want]}`,
  rocks: k => `Shoot ${k.want} rocks: touch them`, loose: k => `Drag the ${PARTS[k.control].toLowerCase()} back to its place`,
};
function paintTip() {
  const e = engine, k = e.tasks[0], [b, s] = $('tip').children; if (!e.mode) return;
  b.textContent = e.mode === 'all' ? '' : k ? TIP[e.broken.has(k.control) ? 'loose' : k.kind](k) : e.mode === 'one' && !e.only ? 'Touch a control to practice it' : '';
  s.textContent = e.mode === 'learn' ? (!k ? '' : k.free ? 'Take your time, there is no timer yet' : 'Now before the time runs out') : e.mode === 'one' ? (e.only ? 'Touch another control to change' : 'For rocks, touch the window') : '';
  room4rocks();
}
function report() {
  const e = engine, most = [...new Set(Object.keys(e.misses).sort((a, b) => e.misses[b] - e.misses[a]).map(k => NAME[k]))].slice(0, 3);
  stopRound(); clearBoard();
  if (!e.done && !e.missed) { askPractice(); return; }
  $('reporttitle').textContent = e.over ? 'Well done' : 'Practice over';
  $('reportwhy').textContent = (e.over ? 'You did every task in time. ' : '') + (most.length ? `Missed most: ${most.join(', ')}.` : 'You missed nothing.');
  $('p-done').textContent = e.done; $('p-missed').textContent = e.missed; $('p-row').textContent = e.bestRow;
  if (e.over) sfx.win(); show('report');
}

// ---- the asteroid flight ----
// Free flight through moving rocks. The rules are in flight.js, the picture in sky.js; here are the buttons, the numbers and the sounds.
let flown = 'normal';
const FLYKEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'boost' }, typed = new Set();
const points = n => Math.floor(n).toLocaleString('en-US');
const askFlight = () => ask('Asteroid flight', 'Fly by hand and do not hit the rocks.', 'flight', [
  ['easy', bars(1), 'Easy', 'Slow, with room to turn', takeOff], ['normal', bars(2), 'Normal', 'More rocks, and they move', takeOff], ['hard', bars(3), 'Hard', 'Fast, and rocks everywhere', takeOff]]);
// trip: a flight of the campaign, { t, set, won, lost }, with a place to reach in place of points.
function takeOff(l, trip) {
  closeHall(); wake(); endFlight(); if (trip) view.setRivals([]); else flown = l; sky ||= new Sky(view); sky.dress(trip?.t); sky.name = trip?.t.to; sky.shake = sky.kick = 0; sky.bits.forEach(b => b.l = 0); body.classList.remove('dead'); $('cracks').replaceChildren(); $('note').className = '';
  const q = flying = { e: null, best: trip ? 0 : +store.get('Fly' + l) || 0, beep: 0, trip, beat: 0, quiet: 0 }; q.e = new Flight(trip ? trip.set : l, flightEvent);
  paintHull(); show('flight'); last = performance.now(); engineHum(0.6);
  // The first flights explain themselves; after that the window stays free.
  const n = +store.get('Cabins') || 0, s = $('say'), coarse = matchMedia('(pointer:coarse)').matches; store.set('Cabins', n + 1);
  const hints = [n < 3 && (coarse ? 'Move the yellow stick with your finger to steer.' : 'Steer with the arrow keys or W A S D, or drag the yellow stick. Space is boost.'), trip && `Fly through every white ring to reach ${trip.t.to[0].toLowerCase() === 't' ? 't' + trip.t.to.slice(1) : trip.t.to}. Each one also repairs the ship.`,
    n < 3 && 'The planet is always below you. If it is overhead, you are upside down.', n < 3 && !trip && 'Fly through a blue ring: +500, and it repairs the ship. Skipping it is free.'].filter(Boolean);
  const hint = () => { if (flying !== q || q.e.over) return; const text = hints.shift(); if (!text) { s.className = ''; return; } s.textContent = text; s.className = 'show'; q.quiet = performance.now() + 5200; clearTimeout(sayEnd); sayEnd = setTimeout(hint, trip ? 4200 : 5000); }; if (hints.length) q.quiet = Infinity; setTimeout(hint, 100);
  try { navigator.wakeLock?.request('screen').then(l => { flying === q ? q.lock = l : l.release(); }, () => {}); } catch { /* not supported */ }
}
function endFlight() { if (!flying) return; flying.lock?.release().catch(() => {}); letGo(); flying = null; engineHum(0); $('say').className = ''; body.classList.remove('dead'); $('cracks').replaceChildren(); view.dirty = 3; }
function flightSize() { const y = $('dash').offsetHeight ? $('dash').getBoundingClientRect().top : flying.low || innerHeight * 0.65, g = $('glass'), k = Math.min(devicePixelRatio || 1, 1.5); flying.low = y; body.style.setProperty('--sill', y + 'px'); body.style.setProperty('--cards', '56px'); body.style.setProperty('--mid', y * 0.37 + 'px'); g.width = innerWidth * k; g.height = innerHeight * k; g.getContext('2d').setTransform(k, 0, 0, k, 0, 0); for (const n of ['horizon', 'radar']) $(n).width = $(n).height = 192; const box = n => $(n).getBoundingClientRect(); sky.resize(innerWidth, innerHeight, y, { stick: box('stick'), boost: box('boost'), horizon: box('horizon'), radar: box('radar'), speed: box('speed'), canvas: $ }); }
function paintHull() { const n = flying.e.lives; $('hull').replaceChildren(...Array.from({ length: HULL }, (_, i) => el('i', i < n ? '' : 'gone'))); $('hull').setAttribute('aria-label', n + ' lives left'); }
function flightEvent(type, x) {
  const { e } = flying;
  if (type === 'hit') { paintHull(); $('hull').children[e.lives].classList.add('now'); sky.shake = 1.6; sky.burst(x, '#ffb060', 70, 22); sfx.hurt(); buzz([120, 50, 120]); flash(MUST, 0.6); crack(0.4); if (e.lives) note(e.lives === 1 ? 'Last life' : e.lives + ' lives left', 'bad'); }
  if (type === 'smash') { sky.shake = Math.max(sky.shake, 0.5); sky.burst(x, '#cdbfa6', 30, 20); sfx.clunk(); buzz(20); }
  if (type === 'ring') { paintHull(); sfx.gold(); buzz(25); const { trip } = flying; flash(trip ? PAPER : BONUS, 0.25); note(x ? 'A life back' : !trip ? '+500' : e.gates.length ? `Ring ${e.all - e.gates.length} of ${e.all}` : 'All rings done', trip && !x ? '' : 'good'); }
  if (type === 'close') { sfx.whoosh(); buzz(12); note(flying.trip ? 'Close!' : 'Close! +100', 'good'); }
  if (type === 'missed') { sfx.clunk(); note('Missed. Turn back', ''); }
  if (type === 'arrived') landed();
  if (type === 'sector' && !flying.trip) { sfx.round(); note('Sector ' + x, 'good'); }
  if (type === 'dead') crashed();
}
function landed() { const q = flying; letGo(); sfx.win(); sfx.whoosh(); buzz([40, 60, 40]); note('You made it', 'good'); engineHum(1); setTimeout(() => { if (flying === q) q.trip.won(); }, 1500); }
function crashed() {
  const q = flying, { e } = q, score = Math.floor(e.score), record = !q.trip && score > q.best; if (record) store.set('Fly' + flown, score);
  letGo(); sfx.boom(); buzz([200, 60, 300]); flash('#fff', 0.95); crack(0.85); sky.shake = 2.2; engineHum(0); q.lock?.release().catch(() => {}); const name = { easy: 'Easy', normal: 'Normal', hard: 'Hard' }[flown];
  setTimeout(() => {
    if (flying !== q) return; if (q.trip) return q.trip.lost(); $('landtitle').textContent = record ? 'New record' : 'Ship lost'; $('landwhy').textContent = `You reached sector ${e.sector} on ${name}.` + (record ? '' : ` Your best is ${points(q.best)}.`);
    $('f-score').textContent = points(score); $('f-rings').textContent = e.rings; $('f-close').textContent = e.close; (record ? sfx.win : sfx.lose)(); show('landed');
  }, 1700);
}
function flightFrame(dt, now) {
  const { e } = flying, was = e.warned.length; if (document.hidden) dt = 0;
  if (!e.over) { steer(); e.tick(dt); } sky.draw(dt, e); view.pace(dt);
  if (body.dataset.screen !== 'flight') return;
  sky.glass($('glass').getContext('2d'), e, 56); if (flying.odd = !flying.odd) horizon($('horizon').getContext('2d'), 192, e, sky.look.dial); else radar($('radar').getContext('2d'), 192, e); { const t = sky.dials[flying.odd ? 'horizon' : 'radar']; if (t) t.needsUpdate = true; }
  const { trip } = flying, p = trip && e.gates.length ? `${e.all - e.gates.length}/${e.all}` : points(trip ? e.left() : e.score), v = String(Math.round(e.speed * 10)), b = trip ? (e.gates.length ? 'rings' : 'to go') : !flying.best ? '' : e.score > flying.best ? 'New record' : 'Best ' + points(flying.best); if ($('points').textContent !== p) $('points').textContent = p; if ($('speed').firstChild.textContent !== v) $('speed').firstChild.textContent = v; if ($('topline').textContent !== b) $('topline').textContent = b;
  if (e.over) return; engineHum(0.35 + e.speed / 160);
  if (trip) { const b = trip.t.beats[flying.beat]; if (b && now > flying.quiet && e.done() >= b[0]) { flying.beat++; flying.quiet = now + 4600; say(b[1], b[2]); } }
  if (e.warned.length && (!was || now > flying.beep) && !e.safe) { const s = Math.min(...e.warned.map(q => q.warn)); if (now > flying.beep) { sfx.tick(s < 1.2); flying.beep = now + (s < 1.2 ? 120 : 260); } }
}
// Steering: a joystick, a circle to move with the finger or the mouse. Dragging on the window does the same, and a computer also has its keys.
const knob = (x, y) => { if (sky) sky.hand = { x, y }; };
function steer() {
  const q = flying, k = q.e.stick, d = q.drag; let x = 0, y = 0;
  if (typed.size && !(typed.size === 1 && typed.has('boost'))) { x = typed.has('right') - typed.has('left'); y = typed.has('up') - typed.has('down'); }
  else if (d) { x = (d.x - d.x0) / d.far; y = (d.y0 - d.y) / d.far; }
  const m = Math.max(1, Math.hypot(x, y)); x /= m; y /= m; knob(x, y); if (d) ({ x, y } = push(x, y));
  k.x = x; k.y = y; const b = typed.has('boost') || q.boost !== undefined; if (b && !k.boost && !q.e.over) { sfx.whoosh(); buzz(12); } k.boost = b; $('boost').classList.toggle('on', b);
}
function letGo() { typed.clear(); knob(0, 0); $('stick').classList.remove('on'); $('boost').classList.remove('on'); if (flying) { flying.drag = null; flying.boost = undefined; Object.assign(flying.e.stick, { x: 0, y: 0, boost: false }); } }
$('boost').addEventListener('pointerdown', e => { if (!flying || flying.e.over) return; e.preventDefault(); $('boost').setPointerCapture?.(e.pointerId); flying.boost = e.pointerId; });
// On the joystick the circle jumps to the finger; on the window the place first touched is the middle.
for (const n of ['stick', 'glass']) {
  const at = $(n), up = e => { if (flying?.drag?.id === e.pointerId) { flying.drag = null; $('stick').classList.remove('on'); } };
  at.addEventListener('pointerdown', e => {
    if (!flying || flying.e.over || flying.drag) return; e.preventDefault(); at.setPointerCapture?.(e.pointerId); const r = $('stick').getBoundingClientRect(), on = n === 'stick';
    flying.drag = { id: e.pointerId, x0: on ? r.left + r.width / 2 : e.clientX, y0: on ? r.top + r.height / 2 : e.clientY, x: e.clientX, y: e.clientY, far: r.width * 0.36 }; $('stick').classList.add('on');
  });
  at.addEventListener('pointermove', e => { const d = flying?.drag; if (d?.id === e.pointerId) { d.x = e.clientX; d.y = e.clientY; } });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) at.addEventListener(t, up);
}
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('boost').addEventListener(n, e => { if (flying?.boost === e.pointerId) flying.boost = undefined; });
$('deck').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (!flying || body.dataset.screen !== 'flight' || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') return show('menu'); const k = FLYKEYS[e.code]; if (!k) return; e.preventDefault(); if (!e.repeat && !flying.e.over) typed.add(k); });
addEventListener('keyup', e => { const k = FLYKEYS[e.code]; if (flying && k && typed.delete(k)) e.preventDefault(); });
addEventListener('blur', () => { if (flying) letGo(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && flying) letGo(); });

// ---- the campaign ----
const clearBoard = () => { $('cards').replaceChildren(); cards.clear(); for (const c in view.rings) view.ring(c); };
// at: the furthest chapter reached (7 = the choice). trip: the chapter whose flight there is done. y4, y7: the years lost at home. ends: endings seen.
const saga = { at: 0, y4: 12, y7: 30, ends: [], ...(() => { try { return JSON.parse(store.get('Story')) || {}; } catch { return {}; } })() }, LAST = CHAPTERS.length;
const keep = () => store.set('Story', JSON.stringify(saga));
let fails = 0, pageNo = 0, sayEnd = 0;
const digit = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><text x="12" y="20" text-anchor="middle" font-size="23" font-weight="800" fill="currentColor">${n}</text></svg>`;
function campaign() {
  if (!saga.at) return chapter(0);
  ask('The Long Night', saga.ends.length ? 'You have seen ' + (saga.ends.length > 1 ? 'both endings.' : 'one of two endings.') : '', 'saga', [
    ['go', drawn('play'), 'Go on', `Chapter ${saga.at + 1}: ${(CHAPTERS[saga.at] || CHOICE).name}`, () => chapter(saga.at, saga.trip === saga.at)],
    ['list', drawn('learn'), 'Pick a chapter', 'Fly one of them again', () => ask('Chapters', '', 'chapter', [...CHAPTERS, CHOICE].slice(0, saga.at + 1).map((c, i) => [i, digit(i + 1), c.name, '', () => chapter(i)]))]]);
}
function say(who, text) { const s = $('say'); s.replaceChildren(el('b', '', who), text); s.className = 'show'; clearTimeout(sayEnd); sayEnd = setTimeout(() => s.className = '', 4200); sfx.say(who); }
// Pages of the story, one at a time. then: what the last button does. pick: big choices in place of that button.
function tale({ head, name, place, pages, last, then, skip, onskip, late, pick }) {
  let i = 0; closeHall(); wake(); view.place(place); view.setRivals([]); view.off = false; body.classList.remove('dead'); $('cracks').replaceChildren();
  $('talehead').textContent = head; $('talename').textContent = name;
  const paint = () => {
    const [who, text] = pages[i], end = i === pages.length - 1, t = $('taletext'), choose = end && pick; $('talewho').textContent = who; $('talewho').dataset.who = who; t.textContent = fill(text, saga); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
    $('talepick').replaceChildren(...(choose ? pick.map(([svg, n, h, act]) => option(svg, n, h, act)) : [])); $('talenext').hidden = !!choose; $('talenext').textContent = end ? last : 'Next';
    $('taleskip').hidden = !skip || (end && !onskip) || (late && !end); $('taleskip').textContent = skip || ''; sfx.chord(pageNo++); sfx.say(who); if (/knock(s|ed)? (on|back)/i.test(text)) sfx.knock(); $('tale').scrollTop = 0;
  };
  $('talenext').onclick = () => { sfx.click(); if (i < pages.length - 1) { i++; paint(); } else then(); };
  $('taleskip').onclick = () => { if (onskip) onskip(); else { i = pages.length - 1; paint(); } };
  paint(); show('tale');
}
function chapter(i, there) {
  const c = CHAPTERS[i], head = `Chapter ${i + 1} of ${LAST + 1}`; if (c) return leg(c, i, head, there);
  tale({ head, name: CHOICE.name, place: CHOICE.place, pages: [...CHOICE.before, ['', CHOICE.ask]], skip: 'Skip', pick: Object.entries(ENDS).map(([key, e]) => [drawn(key), e.pick, e.hint, () => { sfx.gold(); leg(e, key, head); }]) });
}
// One part of the story: its pages, the flight by hand to the place (if there is one and it was not flown yet), and then the tasks there.
function leg(c, at, head, there) {
  fails = 0; const t = there ? null : TRIPS[at], tasks = () => fly(c, at), sail = then => voyage(t, () => { if (at in CHAPTERS) { saga.trip = at; keep(); } then(); });
  const pages = (name, place, pages, then) => tale({ head, name, place, pages, last: 'Fly', then, skip: pages.length > 1 ? 'Skip' : '', onskip: then }), tell = () => pages(c.name, c.place, t?.after ? [...c.before, ...t.pages] : c.before, t?.after ? () => sail(tasks) : tasks);
  if (t && !t.after) pages(t.name, t.from, t.pages, () => sail(tell)); else tell();
}
// After every crash the stones are fewer and calmer and the way is shorter, and after the second one the flight can be skipped.
function voyage(t, then, tries = 0) {
  const k = 0.72 ** tries, f = t.fly; takeOff(null, { t, set: { ...f, n: Math.round(f.n * k), aim: f.aim / k ** 1.5, drift: f.drift * k, far: f.far * 0.85 ** tries, rings: Math.max(3, f.rings - tries) }, won: then, lost: () => tale({
    head: 'The ship went dark', name: t.name, place: t.from, pages: [['Tobi', 'The stones won this time. I patched the ship, and I know a calmer way. Once more?']], last: 'Try again', then: () => voyage(t, then, tries + 1), skip: tries ? 'Skip this flight' : 'Main menu', onskip: tries ? then : () => show('menu') }) });
}
function fly(c, at) { wake(); begin([], { story: c, at, ease: 1 + Math.min(1.2, fails * 0.3) }); }
function arrived() {
  const q = round, { story: c, at } = q, y = engine.years(); view.release(); view.live = false; view.danger = 0; view.speed = 90; sfx.win(); note('You made it', 'good');
  if (c.rate) saga[at === 3 ? 'y4' : 'y7'] = Math.max(c.years[0], y);
  if (at in CHAPTERS) saga.at = Math.max(saga.at, at + 1); else if (!saga.ends.includes(at)) saga.ends.push(at);
  keep();
  setTimeout(() => {
    if (round !== q) return; stopRound(); clearBoard();
    if (at in CHAPTERS) return tale({ head: `Chapter ${at + 1} of ${LAST + 1}`, name: c.name, place: c.place, pages: c.after, last: 'Next chapter', then: () => chapter(at + 1), skip: 'Main menu', onskip: () => show('menu') });
    const other = Object.keys(ENDS).find(k => k !== at);
    tale({ head: 'The Long Night', name: 'The end', place: c.bright, pages: c.after, last: 'Main menu', then: () => show('menu'), skip: saga.ends.includes(other) ? '' : 'Go back and choose differently', late: true, onskip: () => chapter(LAST) });
  }, 1500);
}
function failed() {
  const q = round, { story: c, at } = q; fails++;
  setTimeout(() => {
    if (round !== q) return; stopRound(); clearBoard();
    tale({ head: 'The ship went dark', name: c.name, place: c.place, pages: [['Tobi', 'I woke the ship up again, and I will slow things down a little for you. Once more?']], last: 'Try again', then: () => fly(c, at), skip: 'Main menu', onskip: () => show('menu') });
  }, 1900);
}

// ---- rooms ----
function myName() { const n = $('name').value.trim().slice(0, 12) || 'Pilot ' + (10 + Math.floor(Math.random() * 90)); $('name').value = n; store.set('Name', n); return n; }
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000 + 10000);
function enter(code, creator, matched) {
  wake(); room?.close(); closeHall();
  const r = room = new Room(code, myName(), (t, m) => { if (room === r) heard(t, m); }, relays);
  // The one who opened the room leads it even if someone was quicker to connect.
  if (creator) r.born -= 1e6;
  if (matched) { r.auto = true; setTimeout(() => { if (room === r && !round && r.list().length < 2) { leave(); search(); } }, 9000); }
  if (location.protocol.startsWith('http')) history.replaceState(null, '', location.pathname + location.search + '#' + code);
  $('roomcode').textContent = code; show('lobby'); lobby();
}
function leave() { room?.close(); room = null; if (round) stopRound(); body.classList.remove('dead'); view.setRivals([]); view.off = false; if (location.hash) history.replaceState(null, '', location.pathname + location.search); show('menu'); }
function heard(type, m) {
  if (type === 'state') return lobby();
  if (type === 'left') { if (round && !round.bot) rivalDead(m.f, round.rivals.get(m.f)?.seenT || 0, true); return; }
  if (type === 'go') {
    if (!Array.isArray(m.p) || !m.p.includes(room.id) || (round && !round.ended && !round.shown)) return;
    const seats = [...new Set(m.p)].filter(id => typeof id === 'string').slice(0, SEATS); if (seats.length > 1 && seats.includes(room.id)) play(String(m.r), seats); return;
  }
  if (!round || round.bot || m.r !== round.id) return;
  const r = round.rivals.get(m.f); if (!r) return;
  if (type === 'st' && r.alive) { r.seenT = Math.max(r.seenT || 0, +m.t || 0); r.ready = Math.max(r.ready, +m.w || 0); rivalLoad(r, +m.n || 0, Math.max(0, Math.min(1, +m.u || 0)), Number.isInteger(m.l) ? m.l : LIVES); }
  if (type === 'rdy') r.ready = Math.max(r.ready, +m.w || 0);
  if (type === 'atk' && m.to === room.id) hit(m.a, r);
  if (type === 'dead') rivalDead(m.f, +m.t || 0);
}
// Everyone gets the same seats, so a pilot has the same color on every screen.
function play(id, seats) {
  room.playing = true; room.hello(); const names = new Map(room.list().map(p => [p.id, p.name]));
  begin(seats.map((id, i) => ({ id, name: names.get(id) || 'Pilot ' + (i + 1), color: HULLS[i] })).filter(p => p.id !== room.id), { id, color: HULLS[seats.indexOf(room.id)], born: performance.now() });
}
function start() {
  const p = room.list().slice(0, SEATS).map(p => p.id); if (p.length < 2) return;
  const id = Math.random().toString(36).slice(2, 10); room.send('go', { r: id, p }, true); play(id, p);
}
// Someone who never showed up, or left without a word, must not keep the round open.
setInterval(() => { const q = round; if (q && !q.bot && !q.over && room && performance.now() - q.born > 12000) for (const r of [...q.rivals.values()]) if (r.alive && !room.players.has(r.id) && round === q) rivalDead(r.id, r.seenT || 0, true); }, 1000);
// ---- finding a rival ----
// The hall is one shared room. Whoever has the menu open listens there quietly; those who search say so.
// Of two who search, the one with the smaller id asks and the other says yes. An asker answers nobody until its
// question is answered or 3 seconds pass, so nobody ends up in two pairs.
let hall = null, seek = null;
const called = n => '\u2068' + (n || 'Someone') + '\u2069';
function openHall() {
  if (hall || !crypto.subtle) return;
  const h = hall = new Room('hall', '', (t, m) => { if (hall === h) hallHeard(t, m); }, relays); h.quiet = true; paintHall();
}
function closeHall(slowly) { const h = hall; hall = null; seek?.lock?.release().catch(() => {}); seek = null; if (h) { h.quiet = true; setTimeout(() => h.close(), slowly ? 2300 : 0); } }
function search() {
  wake(); const name = myName(); openHall(); if (!hall) return;
  hall.name = name; hall.born = performance.now(); hall.quiet = false; const s = seek = { ask: null, codes: new Set(), skip: new Map() };
  try { navigator.wakeLock?.request('screen').then(l => { seek === s ? s.lock = l : l.release(); }, () => {}); } catch { /* not supported */ }
  show('search'); hall.hello(); lookAround(); paintHall();
}
function stopSearch() { if (hall) { hall.quiet = true; hall.send('bye', {}, true); } seek?.lock?.release().catch(() => {}); seek = null; show('menu'); paintHall(); }
function lookAround() {
  if (!seek || !hall?.online) return;
  const now = performance.now();
  if (seek.ask && now > seek.ask.until) { seek.skip.set(seek.ask.id, now + 4000); seek.ask = null; }
  if (seek.ask) return;
  const p = [...hall.players.values()].filter(p => p.id > hall.id && !(seek.skip.get(p.id) > now)).sort((a, b) => a.born - b.born)[0]; if (!p) return;
  const code = newCode(); seek.ask = { id: p.id, until: now + 3000 }; seek.codes.add(code); hall.send('ask', { to: p.id, c: code }, true);
}
setInterval(lookAround, 500);
function hallHeard(type, m) {
  if (type === 'state' || type === 'left') { lookAround(); return paintHall(); }
  if (!seek || m.to !== hall.id) return;
  if (type === 'ask' && !seek.ask && /^\d{5}$/.test(m.c)) { hall.send('yes', { to: m.f, c: m.c }, true); matched(m.c, false); }
  else if (type === 'yes' && seek.codes.has(m.c)) matched(m.c, true);
}
function matched(code, creator) { sfx.gold(); buzz([60, 40, 60]); closeHall(true); enter(code, creator, true); }
function paintHall() {
  const l = hall ? [...hall.players.values()] : [];
  $('seeking').textContent = !l.length ? '' : l.length === 1 ? `${called(l[0].name)} is looking for a rival now` : `${l.length} pilots are looking for a rival now`;
  $('searchnote').textContent = !hall?.online ? 'Connecting…' : l.length ? 'Someone is here. Teaming you up…' : 'Nobody else is looking yet. Everyone who opens the game sees your name here and can join you.';
}

function lobby() {
  if (!room) { $('again').hidden = false; $('wait').textContent = ''; $('again').disabled = false; return; }
  const l = room.list(), lead = l[0].me, flying = l.some(p => p.playing && !p.me), full = l.findIndex(p => p.me) >= SEATS, ready = l.length > 1 && !flying && room.online;
  $('players').replaceChildren(...l.map((p, i) => { const li = el('li'), dot = el('i'), b = el('b', '', p.name || '…'); b.dir = 'auto'; dot.style.background = HULLS[i] || '#555'; li.append(dot, b, el('span', '', p.me ? 'you' : p.playing ? 'flying' : i >= SEATS ? 'no seat' : '')); return li; }));
  $('players').classList.toggle('many', l.length > 4);
  const text = !room.online ? 'Connecting…' : full ? `This room is full (${SEATS} pilots).` : l.length < 2 ? (room.other === 'older' ? 'Someone here has an older version of the game. Ask them to close it and open it again.' : room.other ? 'Your game is an older version. Close it and open it again.' : `Waiting for others. Up to ${SEATS} pilots can join.`) : flying ? 'Others are still flying. Next game soon.' : lead ? (l.length < SEATS ? `${l.length} pilots are here. Start, or wait for more.` : '') : `Waiting for ${l[0].name} to start.`;
  // Two who were matched start by themselves.
  if (room.auto && l.length > 1) { room.auto = false; room.found = true; const r = room; if (lead) setTimeout(() => { if (room === r && !round) start(); }, 1800); }
  $('lobbynote').textContent = round ? text : room.auto ? 'Rival found. Connecting…' : room.found && l.length > 1 ? 'Rival found. Starting…' : text; $('start').hidden = !lead; $('start').disabled = !ready;
  $('wait').textContent = text; $('again').hidden = !lead; $('again').disabled = !ready;
}

// ---- buttons ----
$('name').value = store.get('Name') || '';
// The page never asks for full screen: Chrome on Android answers with a notice over the controls that can get stuck there, and a page cannot hide it.
// The installed app gets the whole screen from the manifest, without asking.
const full = () => wake();
$('create').onclick = () => { full(); enter(newCode(), true); };
$('find').onclick = () => { full(); search(); };
$('stopsearch').onclick = stopSearch;
$('joinform').onsubmit = e => { e.preventDefault(); const c = $('code').value.replace(/\D/g, ''); if (c.length !== 5) { $('code').value = ''; $('code').placeholder = '5 digits'; $('code').focus(); return; } full(); enter(c, false); };
$('flight').onclick = askFlight; $('flyagain').onclick = () => takeOff(flown); $('landhome').onclick = $('land').onclick = () => show('menu');
$('campaign').onclick = () => { full(); campaign(); }; $('practice').onclick = askPractice; $('computer').onclick = askLevel; $('more').onclick = askPractice;
$('chooseback').onclick = $('reporthome').onclick = () => show('menu'); $('stop').onclick = () => { if (round?.story) { stopRound(); clearBoard(); show('menu'); return; } if (round?.practice && !engine.over) report(); };
$('share').onclick = async () => {
  const web = location.protocol === 'https:', url = location.origin + location.pathname + location.search + '#' + room.code, text = `Fly against me in Overload. Room ${room.code}`;
  try { if (web && navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Overload', text, url }); else { await navigator.clipboard.writeText(web ? url : room.code); $('share').textContent = 'Copied'; setTimeout(() => $('share').textContent = 'Invite a friend', 1500); } } catch { /* closed by the player */ }
};
$('start').onclick = () => { full(); start(); };
$('again').onclick = () => { full(); room ? start() : solo(level); };
$('leave').onclick = $('home').onclick = leave;
const paintMute = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${isMuted() ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/>'}</svg>`; };
$('mute').onclick = () => { wake(); mute(!isMuted()); paintMute(); }; paintMute();
addEventListener('pagehide', () => { room?.send('bye'); if (seek) hall?.send('bye'); });
if (/^#\d{5}$/.test(location.hash)) { $('code').value = location.hash.slice(1); $('find').className = ''; document.querySelector('#joinform button').className = 'big'; }

// ---- which version this is ----
// The number is always there; with a connection it also says whether the site has a newer one.
const paintVersion = text => $('version').replaceChildren(el('b', '', 'Version ' + VERSION), ` (${DAY})${text}`);
async function checkVersion() {
  if (!location.protocol.startsWith('http') || body.dataset.screen !== 'menu') return;
  try {
    const { version } = await (await fetch('version.json?' + Date.now(), { cache: 'no-store' })).json(); if (!(version > 0)) return;
    if (version <= VERSION) return paintVersion(', up to date');
    paintVersion(`. Version ${version} is out, getting it now…`); (await navigator.serviceWorker?.getRegistration())?.update();
  } catch { paintVersion(''); }
}
paintVersion(''); checkVersion(); setInterval(checkVersion, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkVersion(); });

// ---- installing, and updates ----
const web = location.protocol === 'https:' || location.hostname === '127.0.0.1', apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let prompt = null, installed = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const paintInstall = () => { $('install').hidden = !web || installed; if (installed) $('installhelp').textContent = ''; };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; installed = false; paintInstall(); });
addEventListener('appinstalled', () => { installed = true; paintInstall(); $('installhelp').textContent = 'Installed. Open it from your home screen.'; });
navigator.getInstalledRelatedApps?.().then(l => { if (l.length) { installed = true; paintInstall(); } }).catch(() => {});
$('install').onclick = async () => {
  if (prompt) { const p = prompt; prompt = null; p.prompt(); await p.userChoice.catch(() => {}); return; }
  $('installhelp').textContent = apple ? 'In Safari, tap Share, then Add to Home Screen.' : "Open your browser's menu and choose Install app or Add to Home screen.";
};
paintInstall();
if (web && 'serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let fresh = false;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // A game left open in the background looks for a new version when it comes back, and every few minutes.
  let asked = Date.now(); const ask = () => { if (Date.now() - asked < 15000) return; asked = Date.now(); navigator.serviceWorker.getRegistration().then(r => r?.update()).catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); }); addEventListener('pageshow', ask); setInterval(ask, 300000);
  $('update').onclick = () => { store.set('Name', $('name').value.trim().slice(0, 12)); location.reload(); };
  // A new version came in: move to it, but never in the middle of a game or a room, or while typing.
  const move = () => { if (fresh && !room && !round && body.dataset.screen === 'menu' && !document.activeElement?.matches('input')) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; $('update').hidden = false; move(); } });
  setInterval(move, 3000);
}

window.overload = { get flying() { return flying; }, get sky() { return sky; }, get engine() { return engine; }, get round() { return round; }, get room() { return room; }, get hall() { return hall; }, view };
show('menu'); last = performance.now(); requestAnimationFrame(frame);
