// All sounds are made on the spot; there are no sound files.
let ac, out, hum, noise, muted = false;
try { muted = localStorage.ovMute === '1'; } catch { /* storage blocked */ }
export function wake() {
  if (!ac) {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    ac = new A(); const comp = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.8; out.connect(comp).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(); src.buffer = noise; src.loop = true; f.type = 'lowpass'; f.frequency.value = 130; hum = ac.createGain(); hum.gain.value = 0; src.connect(f).connect(hum).connect(out); src.start();
  }
  if (ac.state === 'suspended') ac.resume();
}
export const isMuted = () => muted;
export function mute(v) { muted = v; try { localStorage.ovMute = v ? '1' : '0'; } catch { /* storage blocked */ } if (out) out.gain.setTargetAtTime(v ? 0 : 0.8, ac.currentTime, 0.02); }
export function engineHum(v) { if (hum) hum.gain.setTargetAtTime(v, ac.currentTime, 0.4); }
function tone(f, len, { to = f, type = 'square', vol = 0.12, at = 0 } = {}) {
  if (!ac || muted) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function hiss(len, freq, { to = freq, vol = 0.3, at = 0, type = 'bandpass', q = 1 } = {}) {
  if (!ac || muted) return; const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02);
}
function swell(f, len, vol) {
  if (!ac || muted) return; const t = ac.currentTime, g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.9); g.gain.linearRampToValueAtTime(0.0001, t + len); g.connect(out);
  for (const [m, v] of [[1, 1], [2.003, 0.35], [3, 0.12]]) { const o = ac.createOscillator(), a = ac.createGain(); a.gain.value = v; o.frequency.value = f * m; o.connect(a).connect(g); o.start(t); o.stop(t + len); }
}
export const sfx = {
  click() { hiss(0.035, 2600, { vol: 0.35, q: 2 }); tone(190, 0.04, { type: 'triangle', vol: 0.2 }); },
  color(i) { tone([262, 330, 392, 523][i], 0.16, { type: 'triangle', vol: 0.28 }); },
  thump() { tone(150, 0.12, { to: 55, type: 'sine', vol: 0.5 }); },
  task() { tone(660, 0.06, { vol: 0.05 }); tone(880, 0.08, { vol: 0.05, at: 0.07 }); },
  gold() { [784, 988, 1175].forEach((f, i) => tone(f, 0.1, { type: 'triangle', vol: 0.14, at: i * 0.06 })); },
  done() { tone(587, 0.08, { type: 'triangle', vol: 0.25 }); tone(880, 0.16, { type: 'triangle', vol: 0.25, at: 0.07 }); },
  wrong() { tone(130, 0.2, { to: 90, type: 'sawtooth', vol: 0.18 }); },
  laser() { tone(1500, 0.14, { to: 180, type: 'sawtooth', vol: 0.12 }); hiss(0.25, 700, { to: 90, vol: 0.4, at: 0.05, type: 'lowpass' }); },
  send() { tone(220, 0.45, { to: 1400, type: 'sawtooth', vol: 0.12 }); hiss(0.5, 500, { to: 4000, vol: 0.2 }); },
  incoming() { [0, 0.16, 0.32].forEach(a => tone(740, 0.13, { to: 440, vol: 0.13, at: a })); hiss(0.6, 200, { to: 60, vol: 0.7, type: 'lowpass', at: 0.05 }); },
  snap() { hiss(0.1, 3400, { vol: 0.5, q: 3 }); tone(1100, 0.22, { to: 160, type: 'sawtooth', vol: 0.1 }); hiss(0.4, 500, { to: 120, vol: 0.35, at: 0.04, type: 'lowpass' }); },
  grab() { tone(330, 0.07, { to: 440, type: 'triangle', vol: 0.2 }); },
  clunk() { tone(130, 0.14, { to: 60, type: 'sine', vol: 0.6 }); hiss(0.06, 1800, { vol: 0.5, q: 2 }); },
  hurt() { hiss(0.8, 700, { to: 50, vol: 0.9, type: 'lowpass' }); tone(200, 0.5, { to: 45, type: 'sawtooth', vol: 0.25 }); [0.25, 0.45].forEach(a => tone(520, 0.14, { to: 390, vol: 0.11, at: a })); },
  rest() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.2, at: i * 0.09 })); hiss(1.4, 300, { to: 2600, vol: 0.25 }); },
  // A slow organ under the story; every page is the next chord.
  chord(i) { [[110, 220, 262, 330], [87, 175, 262, 349], [131, 196, 262, 392], [98, 196, 247, 392]][i % 4].forEach((f, n) => swell(f, 5, n ? 0.05 : 0.11)); },
  knock() { [0, 0.22, 0.44].forEach(at => { tone(170, 0.1, { to: 70, type: 'sine', vol: 0.5, at }); hiss(0.04, 900, { vol: 0.3, at }); }); },
  say(who) { const f = { Tobi: [660, 550], Knock: [262, 392], Maya: [523, 587], Cap: [392, 440] }[who]; if (f) f.forEach((q, i) => tone(q, 0.09, { type: 'triangle', vol: 0.12, at: i * 0.09 })); },
  round() { tone(440, 0.12, { vol: 0.1 }); tone(880, 0.3, { vol: 0.1, at: 0.12 }); },
  splash(k = 1) { hiss(0.9, 2600, { to: 260, vol: 0.75 * k, q: 0.5 }); hiss(1.5, 500, { to: 90, vol: 0.6 * k, type: 'lowpass' }); },
  whoosh() { hiss(0.5, 2400, { to: 180, vol: 0.55, q: 0.8 }); },
  tick(u) { tone(u ? 1250 : 1000, 0.035, { vol: 0.09 }); },
  beat(v) { tone(74, 0.16, { to: 38, type: 'sine', vol: v }); },
  count(go) { tone(go ? 880 : 440, go ? 0.5 : 0.16, { vol: 0.12 }); },
  boom() { hiss(1.8, 900, { to: 40, vol: 1, type: 'lowpass' }); tone(110, 1.2, { to: 24, type: 'sine', vol: 0.8 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.22, at: i * 0.1 })); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, { type: 'triangle', vol: 0.2, at: 0.3 + i * 0.16 })); },
};
export function buzz(p) { if (!muted) try { navigator.vibrate?.(p); } catch { /* not supported */ } }
