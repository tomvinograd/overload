import { Engine, Bot, ATTACKS, pace } from './engine.js';
import { Cockpit, SEQ, SOCKETS, HULLS } from './cockpit.js';
import { Room, RELAYS } from './net.js';
import { sfx, wake, mute, isMuted, engineHum, buzz } from './audio.js';

const $ = id => document.getElementById(id), body = document.body, PAPER = '#fff3d6', GOLD = '#ffc21a', HOT = '#ff3d8b', RED = '#ff3a1e';
const store = { get(k) { try { return localStorage['ov' + k]; } catch { return null; } }, set(k, v) { try { localStorage['ov' + k] = v; } catch { /* storage blocked */ } } };
const time = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const params = new URLSearchParams(location.search);
// Another relay can be given in the address, for a private server or for tests.
const relays = params.get('relay') ? [params.get('relay')] : RELAYS;

let engine = null, room = null, round = null, last = 0, cards = new Map(), nextBeat = 0, nextTick = 0;

await Promise.all([document.fonts.load('700 40px Karantina', 'A1'), document.fonts.load('500 16px Rubik', 'A1'), document.fonts.load('800 16px Rubik', 'A1')]).catch(() => {});
let view;
try {
  view = new Cockpit($('view'), {
    hold(c, on) { if (!engine) return; engine.hold(c, on); if (c === 'button') { on ? sfx.thump() : sfx.click(); if (on) buzz(12); } },
    set(c, v) { if (engine?.set(c, v)) { sfx.click(); buzz(8); } },
    toggle(i) { engine?.toggle(i); sfx.click(); buzz(10); },
    turn(d) { const e = engine; if (!e) return; const a = Math.floor(view.wheelTurn * 1.6); if (a !== view.notch) { view.notch = a; sfx.click(); } e.turn(d); },
    color(i) { sfx.color(i); buzz(10); engine?.color(i); },
    rock() { sfx.laser(); buzz(20); engine?.rock(); },
  });
} catch (e) { document.querySelector('#menu .lead').textContent = 'This browser cannot show 3D (WebGL), so the game cannot run here.'; throw e; }

const show = s => { body.dataset.screen = s; sill(); };
function sill() { const y = (1 - view.limit) / 2 * innerHeight; body.style.setProperty('--sill', y + 'px'); room4rocks(); }
function room4rocks() { const b = body.dataset.screen === 'play' ? Math.max(62, $('cards').getBoundingClientRect().bottom) : 0; body.style.setProperty('--cards', b + 'px'); view.top = Math.min(0.88, 1 - b / innerHeight * 2); }
addEventListener('resize', sill);
function note(text, kind) { const n = $('note'); n.textContent = text; n.className = ''; void n.offsetWidth; n.className = 'show ' + kind; }
function flash(color, a) { const f = $('flash'); f.style.background = color; f.animate([{ opacity: a }, { opacity: 0 }], { duration: 450 }); }

// ---- task cards ----
const NAME = { knob: 'Power', throttle: 'Thrust', slider: 'Radio', switches: 'Switch', seq: 'Colors', wheel: 'Valve', mash: 'Pump', hold: 'Pump', plug: 'Cable', rocks: 'Rocks' };
const HOW = { knob: 'turn to', throttle: 'push to', slider: 'slide to', switches: 'set to', seq: 'press in order', wheel: 'spin', mash: 'hit', hold: 'hold down', plug: 'plug into', rocks: 'shoot' };
const VERB = { knob: 'Turn power to', throttle: 'Push thrust to', slider: 'Slide radio to', switches: 'Set switches', seq: 'Press colors', wheel: 'Spin the valve', mash: 'Hit the pump', hold: 'Hold the pump', plug: 'Plug cable into', rocks: 'Shoot asteroids' };
function addCard(k) {
  const c = el('div', `card ${k.source}`), s = el('small', '', NAME[k.kind]), w = el('div', 'want'), bar = el('div', 'bar'), i = el('i');
  s.append(el('em', '', k.source === 'gold' ? '→ ' + ATTACKS[k.attack].name : HOW[k.kind]));
  if (k.control === 'switches') { const g = el('div', 'sw'); for (let n = 0; n < 4; n++) g.append(el('i', k.want >> n & 1 ? 'on' : '')); w.append(g); }
  else if (k.kind === 'seq') { w.classList.add('dots'); if (k.want.length > 3) c.classList.add('busy'); for (const q of k.want) { const d = el('span', 'dot', SEQ[q].mark); d.style.background = SEQ[q].css; w.append(d); } }
  else if (k.kind === 'plug') w.textContent = SOCKETS[k.want];
  else if (typeof k.want === 'number') w.textContent = k.want;
  bar.append(i); c.append(s, w, bar); $('cards').append(c); cards.set(k, { c, w, i }); room4rocks();
}
function dropCard(k, how) { const q = cards.get(k); if (!q) return; cards.delete(k); q.c.classList.add(how); setTimeout(() => { q.c.remove(); room4rocks(); }, how === 'ok' ? 260 : 230); }
function paintCards() {
  for (const [k, q] of cards) {
    const u = Math.max(0, k.left / k.total), late = k.source !== 'gold' && k.left < 2.6; q.i.style.transform = `scaleX(${u})`; q.c.classList.toggle('late', late);
    let t = null;
    if (k.kind === 'mash' || k.kind === 'rocks') t = '×' + (k.want - k.prog);
    if (k.kind === 'wheel') t = '×' + Math.max(0, k.want - Math.abs(k.prog)).toFixed(1);
    if (k.kind === 'hold') { t = Math.max(0, k.want - k.prog).toFixed(1) + 's'; q.w.classList.add('sm'); }
    if (t !== null && t !== q.t) q.w.textContent = q.t = t;
    if (k.kind === 'seq' && q.t !== k.prog) { q.t = k.prog; [...q.w.children].forEach((d, n) => d.classList.toggle('hit', n < k.prog)); }
    view.ring(k.control, k.source === 'gold' ? GOLD : late ? (performance.now() % 260 < 130 ? RED : '#5a130a') : k.source === 'attack' ? HOT : PAPER);
  }
}

// ---- a round ----
function begin(rivals, opts) {
  if (round) stopRound();
  wake(); engineHum(0.5);
  round = { rivals: new Map(rivals.map((r, i) => [r.id, { ...r, color: HULLS[i % 4], alive: true, t: 0, n: 0, u: 1 }])), ...opts, count: 3.4, over: false, death: 0, target: null };
  engine = new Engine(event); view.setRivals([...round.rivals.values()]); view.off = false; view.fx = {}; view.danger = 0; body.classList.remove('dead', 'glitch'); $('fog').className = '';
  $('cards').replaceChildren(); cards.clear(); view.dropRocks(); paintRivals(); $('clock').textContent = '0:00'; show('play'); last = performance.now();
  try { navigator.wakeLock?.request('screen').then(l => { round ? round.lock = l : l.release(); }, () => {}); } catch { /* not supported */ }
}
function stopRound() { view.release(); view.live = false; view.dropRocks(); round?.lock?.release().catch(() => {}); round = null; engine = null; $('count').textContent = ''; engineHum(0); view.fx = {}; view.danger = 0; view.speed = 14; body.classList.remove('glitch'); $('fog').className = ''; }

function event(type, k) {
  if (type === 'task') { addCard(k); if (k.control === 'rocks') view.addRocks(k); k.source === 'gold' ? sfx.gold() : k.source === 'normal' && sfx.task(); }
  if (type === 'done' || type === 'gone') { dropCard(k, type === 'done' ? 'ok' : 'lost'); view.ring(k.control); if (k.control === 'rocks') view.dropRocks(k); }
  if (type === 'done') { sfx.done(); buzz(25); if (k.source === 'gold') attack(k.attack); }
  if (type === 'wrong') { sfx.wrong(); cards.get(k)?.c.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 160 }); }
  if (type === 'fx') { view.fx[k] = true; if (k === 'fog') $('fog').className = 'on'; if (k === 'glitch') body.classList.add('glitch'); }
  if (type === 'fxend') { delete view.fx[k]; if (k === 'fog') $('fog').className = ''; if (k === 'glitch') body.classList.remove('glitch'); }
  if (type === 'dead') die(k);
}
function aim() { const up = [...round.rivals.values()].filter(r => r.alive); return up.find(r => r.id === round.target) || up[0]; }
function attack(kind) {
  const r = aim(); if (!r) return;
  sfx.send(); note(ATTACKS[kind].name + ' sent', 'good'); view.launch(r.id, false);
  if (round.bot) { const b = round.bot; setTimeout(() => b.attacked(kind), 500); } else room?.send('atk', { r: round.id, to: r.id, a: kind }, true);
  // With more than one rival, attacks go round unless one was picked.
  if (!round.target && round.rivals.size > 1) { const m = round.rivals; m.delete(r.id); m.set(r.id, r); paintRivals(); }
}
function hit(kind, from) {
  if (!round || round.over || !engine || engine.dead || !Object.hasOwn(ATTACKS, kind)) return;
  const e = engine; sfx.incoming(); buzz([40, 40, 80]); note(ATTACKS[kind].name + '!', 'bad');
  view.launch(from.id, true);
  // By the clock, not by the animation: a hidden tab draws nothing.
  setTimeout(() => { if (engine !== e || e.dead || round.over) return; view.shake = 1; flash(HOT, 0.45); e.attacked(kind, from.name); }, 500);
}
function die(k) {
  round.death = engine.t; round.killer = k; view.release(); view.live = false; view.fx = {}; $('fog').className = ''; body.classList.remove('glitch'); view.shake = 2.2; view.off = true; view.danger = 0; view.speed = 3; sfx.boom(); buzz([200, 60, 300]); flash('#fff', 0.95); crack(); body.classList.add('dead'); engineHum(0);
  if (!round.bot) room?.send('dead', { r: round.id, t: engine.t }, true);
  settle();
}
function crack() {
  const s = $('cracks'), w = innerWidth, h = innerHeight, cx = w * (0.35 + Math.random() * 0.3), cy = h * 0.25; s.setAttribute('viewBox', `0 0 ${w} ${h}`); let d = '';
  for (let i = 0; i < 13; i++) { let a = i / 13 * 6.28 + Math.random() * 0.3, x = cx, y = cy; d += `M${x} ${y}`; for (let j = 0; j < 7; j++) { a += (Math.random() - 0.5) * 0.7; const l = (0.03 + Math.random() * 0.07) * Math.max(w, h); x += Math.cos(a) * l; y += Math.sin(a) * l; d += `L${x.toFixed()} ${y.toFixed()}`; } }
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.replaceChildren(p);
}
function rivalDead(id, t, gone) {
  const r = round?.rivals.get(id); if (!r || !r.alive || round.over) return;
  r.alive = false; r.t = t; r.gone = gone; view.blowShip(id); sfx.boom(); paintRivals(); if (!engine.dead) note(`${r.name} is out`, 'good'); settle();
}
function settle() {
  const up = [...round.rivals.values()].filter(r => r.alive).length, me = !engine.dead, q = round;
  if (up + (me ? 1 : 0) > 1) { if (!me) setTimeout(() => round === q && !q.over && result(false), 1700); return; }
  // Last one flying. If I fell too, wait a moment: the other may have fallen first.
  if (me) { round.over = true; view.release(); view.live = false; setTimeout(() => round === q && result(true), 1300); } else setTimeout(() => { if (round === q && !q.over) { q.over = true; result(true); } }, 1700);
}
function result(final) {
  const q = round, rows = [{ id: room?.id || '', name: 'You', me: true, alive: !engine.dead, t: engine.t }, ...q.rivals.values()].sort((a, b) => b.alive - a.alive || b.t - a.t || (a.id < b.id ? -1 : 1)), won = final && rows[0].me;
  const best = Math.max(+store.get('Best') || 0, engine.t); store.set('Best', best);
  $('result').className = 'sheet ' + (won ? 'won' : 'lost'); $('verdict').textContent = won ? 'You win' : 'You are out';
  const gone = won && [...q.rivals.values()].every(r => r.gone);
  $('why').textContent = q.killer ? `Time ran out: ${VERB[q.killer.kind].toLowerCase()}${{ knob: 1, throttle: 1, slider: 1 }[q.killer.kind] ? ' ' + q.killer.want : q.killer.kind === 'plug' ? ' ' + SOCKETS[q.killer.want] : ''}.` : gone ? 'Your rival lost the connection.' : won ? 'You flew longer than everyone else.' : '';
  $('ranks').replaceChildren(...rows.map((r, i) => { const li = el('li', final && !i ? 'first' : ''), dot = el('i'); dot.style.background = r.me ? '#e6dcc4' : r.color; const b = el('b', '', r.name); b.dir = 'auto'; li.append(dot, b, el('span', '', r.alive ? (final ? time(engine.t) : 'still flying') : time(r.t))); return li; }));
  $('s-done').textContent = engine.done; $('s-sent').textContent = engine.sent; $('s-best').textContent = time(best);
  if (!q.shown) { q.shown = true; won ? sfx.win() : sfx.lose(); if (room) { room.playing = false; room.hello(); } }
  if (final) { q.over = true; q.ended = true; engineHum(0); round.lock?.release().catch(() => {}); }
  body.classList.remove('dead', 'glitch'); $('fog').className = ''; view.fx = {}; view.danger = 0; $('cards').replaceChildren(); cards.clear(); view.dropRocks(); for (const c in view.rings) view.ring(c);
  show('result'); lobby();
}
function paintRivals() {
  $('rivals').replaceChildren(...[...round.rivals.values()].map(r => {
    const b = r.chip = el('button', 'rival'), dot = el('i'); dot.style.background = r.color; const n = el('b', '', r.name); n.dir = 'auto'; r.num = el('span', '', ''); r.bar = el('u'); b.append(dot, n, r.num, r.bar);
    b.onclick = () => { if (round.rivals.size > 1 && r.alive) { round.target = round.target === r.id ? null : r.id; paintRivals(); } };
    b.style.pointerEvents = round.rivals.size > 1 ? 'auto' : 'none'; b.classList.toggle('out', !r.alive); b.classList.toggle('aim', round.target === r.id && r.alive); return b;
  }));
}
function rivalLoad(r, n, u) { r.n = n; r.u = u; if (!r.chip) return; r.num.textContent = n ? n + (n === 1 ? ' task' : ' tasks') : ''; r.bar.style.setProperty('--u', n ? u : 1); r.bar.style.setProperty('--c', n && u < 0.3 ? '#ff4a2e' : '#7fe0a8'); }

// ---- time ----
function step(now) {
  let dt = Math.max(0, (now - last) / 1000); last = now;
  if (!round) return dt;
  if (round.count > 0) {
    const a = Math.ceil(round.count - 0.4); round.count -= dt; const b = Math.ceil(round.count - 0.4);
    if (a !== b || !$('count').textContent) { $('count').textContent = b > 0 ? b : 'Go'; sfx.count(b <= 0); }
    if (round.count <= 0.4 && !view.live && !engine.dead) { view.live = true; round.count = 0; setTimeout(() => $('count').textContent = '', 450); }
    return dt;
  }
  // After a pause (a phone call, another tab) the missed time still counts, in small steps.
  for (let left = Math.min(dt, 60); left > 0 && round && !round.ended; left -= 0.05) {
    const d = Math.min(0.05, left);
    if (!engine.dead && !round.over) engine.tick(d);
    if (round?.bot && !round.over) round.bot.tick(d);
  }
  if (!round || !engine) return dt;
  if (!engine.dead && !round.over) {
    $('clock').textContent = time(engine.t); view.speed = 14 + 55 * (1 - Math.exp(-engine.t / 60));
    const l = engine.load(); let least = 9; for (const k of engine.tasks) if (k.source !== 'gold') least = Math.min(least, k.left);
    view.danger = least < 2.6 ? 1 - least / 2.6 * 0.6 : 0;
    if (least < 2.6 && now > nextTick) { sfx.tick(least < 1.2); nextTick = now + (least < 1.2 ? 130 : 260); }
    if (now > nextBeat) { sfx.beat(0.3); nextBeat = now + 60000 / (92 + 90 * (1 - pace(engine.t).mult)); }
    if (round.bot && now > (round.say || 0)) { round.say = now + 250; const b = round.rivals.get('bot'); rivalLoad(b, round.bot.load().n, round.bot.load().u); }
    if (!round.bot && now > (round.say || 0)) { round.say = now + 500; room?.send('st', { r: round.id, n: l.n, u: +l.u.toFixed(2) }); }
  }
  return dt;
}
function frame(now) { requestAnimationFrame(frame); const dt = step(now); if (round) paintCards(); view.draw(Math.min(dt, 0.1), engine?.ctl); }
// Hidden tabs get no frames; keep the clock honest anyway.
setInterval(() => { if (document.hidden && round) step(performance.now()); }, 500);

// ---- against the computer ----
let level = 'normal';
function solo(l) {
  level = l; const names = { easy: 'Rookie', normal: 'Pilot', hard: 'Ace' };
  const bot = new Bot(l, (t, x) => { if (!round || round.bot !== bot) return; const r = round.rivals.get('bot'); if (t === 'attack') hit(x, r); if (t === 'dead') rivalDead('bot', x); });
  begin([{ id: 'bot', name: names[l] }], { bot });
}

// ---- rooms ----
function myName() { const n = $('name').value.trim().slice(0, 12) || 'Pilot ' + (10 + Math.floor(Math.random() * 90)); $('name').value = n; store.set('Name', n); return n; }
function enter(code, creator) {
  wake(); room?.close();
  const r = room = new Room(code, myName(), (t, m) => { if (room === r) heard(t, m); }, relays);
  // The one who opened the room leads it even if someone was quicker to connect.
  if (creator) r.born -= 1e6;
  if (location.protocol.startsWith('http')) history.replaceState(null, '', location.pathname + location.search + '#' + code);
  $('roomcode').textContent = code; show('lobby'); lobby();
}
function leave() { room?.close(); room = null; if (round) stopRound(); body.classList.remove('dead'); view.setRivals([]); view.off = false; if (location.hash) history.replaceState(null, '', location.pathname + location.search); show('menu'); }
function heard(type, m) {
  if (type === 'state') return lobby();
  if (type === 'left') { if (round && !round.bot) rivalDead(m.f, round.rivals.get(m.f)?.seenT ?? engine.t, true); return; }
  if (type === 'go') {
    if (!Array.isArray(m.p) || !m.p.includes(room.id) || (round && !round.ended && !round.shown)) return;
    const others = room.list().filter(p => !p.me && m.p.includes(p.id)); if (others.length) play(String(m.r), others); return;
  }
  if (!round || round.bot || m.r !== round.id) return;
  const r = round.rivals.get(m.f); if (!r) return;
  if (type === 'st') { r.seenT = engine.t; if (r.alive) rivalLoad(r, +m.n || 0, Math.max(0, Math.min(1, +m.u || 0))); }
  if (type === 'atk' && m.to === room.id) hit(m.a, r);
  if (type === 'dead') rivalDead(m.f, +m.t || 0);
}
function play(id, others) { room.playing = true; room.hello(); begin(others.slice(0, 3).map(p => ({ id: p.id, name: p.name || 'Pilot' })), { id }); }
function start() {
  const l = room.list().slice(0, 4), id = Math.random().toString(36).slice(2, 10); if (l.length < 2) return;
  room.send('go', { r: id, p: l.map(p => p.id) }, true); play(id, l.filter(p => !p.me));
}
function lobby() {
  if (!room) { $('again').hidden = false; $('wait').textContent = ''; $('again').disabled = false; return; }
  const l = room.list(), lead = l[0].me, flying = l.some(p => p.playing && !p.me), full = l.findIndex(p => p.me) > 3, ready = l.length > 1 && !flying && room.online;
  $('players').replaceChildren(...l.map((p, i) => { const li = el('li'), dot = el('i'), b = el('b', '', p.name || '…'); b.dir = 'auto'; dot.style.background = p.me ? '#e6dcc4' : HULLS[(i || 1) - 1 & 3]; li.append(dot, b, el('span', '', p.me ? 'you' : p.playing ? 'flying' : i > 3 ? 'no seat' : '')); return li; }));
  const text = !room.online ? 'Connecting…' : full ? 'This room is full (4 pilots).' : l.length < 2 ? 'Waiting for a rival to join.' : flying ? 'Others are still flying. Next round soon.' : lead ? '' : `Waiting for ${l[0].name} to start.`;
  $('lobbynote').textContent = text; $('start').hidden = !lead; $('start').disabled = !ready;
  $('wait').textContent = text; $('again').hidden = !lead; $('again').disabled = !ready;
}

// ---- buttons ----
$('name').value = store.get('Name') || '';
const full = () => { wake(); if (matchMedia('(pointer:coarse)').matches && !document.fullscreenElement) document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {}); };
$('create').onclick = () => { full(); enter(String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000 + 10000), true); };
$('joinform').onsubmit = e => { e.preventDefault(); const c = $('code').value.replace(/\D/g, ''); if (c.length !== 5) { $('code').value = ''; $('code').placeholder = '5 digits'; $('code').focus(); return; } full(); enter(c, false); };
document.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { full(); myName(); solo(b.dataset.level); });
$('share').onclick = async () => {
  const web = location.protocol === 'https:', url = location.origin + location.pathname + location.search + '#' + room.code, text = `Fly against me in Overload. Room ${room.code}`;
  try { if (web && navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'Overload', text, url }); else { await navigator.clipboard.writeText(web ? url : room.code); $('share').textContent = 'Copied'; setTimeout(() => $('share').textContent = 'Invite a friend', 1500); } } catch { /* closed by the player */ }
};
$('start').onclick = () => { full(); start(); };
$('again').onclick = () => { full(); room ? start() : solo(level); };
$('leave').onclick = $('home').onclick = leave;
const paintMute = () => { $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/>${isMuted() ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/>'}</svg>`; };
$('mute').onclick = () => { wake(); mute(!isMuted()); paintMute(); }; paintMute();
addEventListener('pagehide', () => room?.send('bye'));
if (/^#\d{5}$/.test(location.hash)) { $('code').value = location.hash.slice(1); $('create').className = ''; document.querySelector('#joinform button').className = 'big'; }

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
  // A new version came in: move to it, but never in the middle of a game or a room, or while typing.
  const move = () => { if (fresh && !room && !round && body.dataset.screen === 'menu' && !document.activeElement?.matches('input')) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) { fresh = true; move(); } });
  setInterval(move, 3000);
}

window.overload = { get engine() { return engine; }, get round() { return round; }, get room() { return room; }, view };
show('menu'); last = performance.now(); requestAnimationFrame(frame);
