// Rooms without a server of our own: players meet on public message relays (MQTT over WebSocket).
// Every message goes through all relays at once and is read once, so one relay being down is fine.
// Messages are encrypted with a key made from the room number.
export const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const VERSION = 3;   // 3: rounds with a break, attacks picked by level

const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, body) {
  const head = [type]; let n = body.length;
  do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; head.push(d); } while (n);
  const out = new Uint8Array(head.length + body.length); out.set(head); out.set(body, head.length); return out;
}

class Relay {
  constructor(url, topic, onData, onState) { Object.assign(this, { url, topic, onData, onState }); this.ready = false; this.wait = 500; this.open(); }
  open() {
    if (this.closed) return;
    let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return; }
    ws.binaryType = 'arraybuffer';
    let buf = new Uint8Array(0);
    const id = 'ov' + Math.random().toString(36).slice(2, 14);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str(id)]));
    ws.onmessage = e => {
      const add = new Uint8Array(e.data), all = new Uint8Array(buf.length + add.length); all.set(buf); all.set(add, buf.length); buf = all;
      for (;;) {
        let n = 0, m = 1, i = 1, b;
        do { if (i >= buf.length) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128);
        if (buf.length < i + n) return;
        const type = buf[0] >> 4, qos = (buf[0] >> 1) & 3, body = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (type === 2) { if (body[1] !== 0) return ws.close(); ws.send(packet(0x82, [0, 1, ...str(this.topic), 0])); }
        if (type === 9) { this.ready = true; this.wait = 500; this.onState(); }
        if (type === 3) { const l = (body[0] << 8) | body[1]; this.onData(body.slice(2 + l + (qos ? 2 : 0))); }
      }
    };
    ws.onclose = () => {
      clearInterval(this.ping);
      if (this.ready) { this.ready = false; this.onState(); }
      if (!this.closed) setTimeout(() => this.open(), this.wait = Math.min(8000, this.wait * 2));
    };
    clearInterval(this.ping);
    this.ping = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000);
  }
  send(data) { if (this.ready && this.ws.readyState === 1) this.ws.send(packet(0x30, [...str(this.topic), ...data])); }
  close() { this.closed = true; clearInterval(this.ping); try { this.ws.close(); } catch { /* already closed */ } }
}

export class Room {
  // on(type, message) — messages of the others; on('state') — connection or player list changed
  constructor(code, name, on, relays = RELAYS) {
    this.code = code; this.name = name; this.on = on;
    this.id = Math.random().toString(36).slice(2, 10);
    this.born = performance.now(); this.seq = 0; this.seen = new Set(); this.players = new Map(); this.playing = false;
    this.setup(relays);
  }
  async setup(relays) {
    const raw = await crypto.subtle.digest('SHA-256', enc.encode('overload-key-' + this.code));
    this.key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('overload-room-' + this.code)));
    const topic = 'ovld1/' + [...h.slice(0, 10)].map(x => x.toString(16).padStart(2, '0')).join('');
    if (this.closed) return;
    this.relays = relays.map(u => new Relay(u, topic, d => this.read(d), () => { this.hello(); this.on('state'); }));
    this.beat = setInterval(() => { this.hello(); this.sweep(); }, 1000);
  }
  get online() { return !!this.relays && this.relays.some(r => r.ready); }
  // A quiet one only listens; nobody sees it.
  hello() { if (!this.quiet) this.send('hi', { n: this.name, age: Math.round(performance.now() - this.born), g: this.playing ? 1 : 0 }); }
  async send(type, body = {}, repeat = false) {
    if (!this.key || this.closed) return;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const text = enc.encode(JSON.stringify({ ...body, k: type, f: this.id, s: ++this.seq, v: VERSION }));
    const box = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, text));
    const data = new Uint8Array(12 + box.length); data.set(iv); data.set(box, 12);
    const go = () => { if (this.relays) for (const r of this.relays) r.send(data); };
    go();
    // Important messages are sent again in case one got lost; the reader ignores repeats.
    if (repeat) for (const ms of [250, 900, 2000]) setTimeout(go, ms);
  }
  async read(data) {
    let m;
    try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, this.key, data.slice(12)))); } catch { return; }
    // Two versions of the game cannot fly together; the lobby says so.
    if (!this.closed && Number.isInteger(m.v) && m.v !== VERSION) { const first = !this.other; this.other = m.v > VERSION ? 'newer' : 'older'; clearTimeout(this.otherT); this.otherT = setTimeout(() => { this.other = null; this.on('state'); }, 5000); if (first) this.on('state'); return; }
    if (this.closed || m.v !== VERSION || m.f === this.id || typeof m.f !== 'string') return;
    const tag = m.f + m.s; if (this.seen.has(tag)) return; this.seen.add(tag);
    if (this.seen.size > 4000) this.seen = new Set([...this.seen].slice(-1000));
    const now = performance.now();
    let p = this.players.get(m.f);
    if (m.k === 'bye') { if (p) { this.players.delete(m.f); this.on('left', { f: m.f }); this.on('state'); } return; }
    if (!p) {
      if (m.k !== 'hi') return;
      this.players.set(m.f, p = { id: m.f, born: now - m.age }); this.hello();
    }
    p.at = now;
    if (m.k === 'hi') { const was = p.name + p.playing; p.name = String(m.n || '').slice(0, 12); p.playing = !!m.g; if (was !== p.name + p.playing) this.on('state'); }
    else this.on(m.k, m);
  }
  sweep() {
    const now = performance.now();
    for (const p of this.players.values()) if (now - p.at > 9000) { this.players.delete(p.id); this.on('left', { f: p.id }); this.on('state'); }
  }
  // The one who has been here longest leads the room.
  list() { return [{ id: this.id, name: this.name, born: this.born, playing: this.playing, me: true }, ...this.players.values()].sort((a, b) => a.born - b.born); }
  close() { this.send('bye').then(() => { this.closed = true; clearInterval(this.beat); setTimeout(() => this.relays?.forEach(r => r.close()), 200); }); }
}
