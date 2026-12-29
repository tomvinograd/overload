import puppeteer from 'puppeteer-core'; import http from 'node:http'; import { createRequire } from 'node:module'; import { readFileSync, mkdirSync } from 'node:fs';
export const wait = ms => new Promise(r => setTimeout(r, ms));
mkdirSync('tests/out', { recursive: true });
export async function open(sizes, query = '') {
  const srv = http.createServer((q, s) => { const f = q.url.split('?')[0].slice(1) || 'index.html'; try { const b = readFileSync('docs/' + f); s.setHeader('content-type', { html: 'text/html', js: 'text/javascript', png: 'image/png' }[f.split('.').pop()] || 'application/manifest+json'); s.end(b); } catch { s.writeHead(404); s.end(); } }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const errors = [], pages = [];
  for (const [w, h, touch] of sizes) {
    const ctx = await browser.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: touch ? 2 : 1, hasTouch: !!touch, isMobile: !!touch });
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && errors.push(m.text()));
    await p.goto(`http://127.0.0.1:${srv.address().port}/${query}`); await p.waitForFunction('window.overload', { timeout: 20000 }); pages.push(p);
  }
  return { browser, pages, errors, close: async () => { await browser.close(); srv.close(); } };
}
// A small message relay on this computer, in place of the public ones.
export async function relay() {
  const { WebSocketServer } = createRequire(import.meta.url)('ws'), all = new Set(), w = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  w.on('connection', s => { s.on('close', () => all.delete(s)); s.on('message', b => { const t = b[0] >> 4; if (t === 1) s.send(Buffer.from([0x20, 2, 0, 0])); if (t === 8) { s.topic = b.subarray(6, 6 + b.readUInt16BE(4)).toString(); all.add(s); s.send(Buffer.from([0x90, 3, 0, 1, 0])); } if (t === 12) s.send(Buffer.from([0xd0, 0]));
    if (t === 3) { let i = 1; while (b[i] & 128) i++; const n = b.readUInt16BE(i + 1), topic = b.subarray(i + 3, i + 3 + n).toString(); for (const o of all) if (o.topic === topic) o.send(b); } }); });
  await new Promise(r => w.on('listening', r)); return '?relay=ws://127.0.0.1:' + w.address().port;
}
// Answers both questions of the break.
const LV = { jam: 1, surge: 1, rocks: 1, virus: 3, leak: 2, breach: 2, blackout: 2, meltdown: 3, breakup: 3 };
export async function pick(p, key) { await wait(500); await p.click(`[data-hard="${LV[key]}"]`); await wait(300); await p.click(`[data-pick=${key}]`); }
// Real fingers (or a real mouse) on the page. do(kind, k): works one control through the screen; k = { want, ctl }.
export async function hands(p, touch) {
  const cdp = await p.createCDPSession();
  const ev = async (type, x, y) => touch ? cdp.send('Input.dispatchTouchEvent', { type: { d: 'touchStart', m: 'touchMove', u: 'touchEnd' }[type], touchPoints: type === 'u' ? [] : [{ x, y }] }) : cdp.send('Input.dispatchMouseEvent', { type: { d: 'mousePressed', m: 'mouseMoved', u: 'mouseReleased' }[type], x, y, button: 'left', buttons: type === 'u' ? 0 : 1, clickCount: 1 });
  const at = (k, x, y) => p.evaluate((k, x, y) => overload.view.spot(k, x, y), k, x, y);
  const path = async (k, pts) => { let q; for (let i = 0; i < pts.length; i++) { q = await at(k, ...pts[i]); await ev(i ? 'm' : 'd', q.x, q.y); } await ev('u', q.x, q.y); };
  const tap = async (k, x, y) => { const q = await at(k, x, y); await ev('d', q.x, q.y); await ev('u', q.x, q.y); };
  const arc = (cy, r, a, b) => Array.from({ length: 1 + Math.max(4, Math.ceil(Math.abs(b - a) / 0.35)) }, (_, i, ) => { const n = Math.max(4, Math.ceil(Math.abs(b - a) / 0.35)), q = a + (b - a) * i / n; return [Math.sin(q) * r, cy + Math.cos(q) * r]; });
  const COL = [-0.57, -0.19, 0.19, 0.57];
  const work = async (kind, k, n = 0) => {
    if (kind === 'knob') { const s = Math.PI / 5.4; await path('knob', arc(-0.04, 0.3, 0.5, 0.5 + (k.want - k.ctl.knob) * s)); }
    if (kind === 'throttle') { const d = (k.want - k.ctl.throttle) * 0.16, y = d > 0 ? -0.35 : 0.35; await path('throttle', [[0, y], [0, y + d / 2], [0.1, y + d]]); }
    if (kind === 'slider') { const d = (k.want - k.ctl.slider) * 1.2 / 7, x = d > 0 ? -0.65 : 0.65; await path('slider', [[x, 0], [x + d / 2, 0], [x + d, 0]]); }
    if (kind === 'switches') for (let i = 0; i < 4; i++) if ((k.want ^ k.ctl.switches) >> i & 1) await tap('switches', COL[i], 0);
    if (kind === 'seq') for (const i of k.want) await tap('seq', COL[i], -0.1);
    if (kind === 'wheel') await path('wheel', arc(-0.05, 0.3, 0, (n ? -1 : 1) * (k.want * 6.29 + 0.4)));
    if (kind === 'mash') for (let i = 0; i < k.want; i++) await tap('button', 0, 0);
    if (kind === 'hold') { const q = await at('button', 0, 0); await ev('d', q.x, q.y); await wait(k.want * 1000 + 120); await ev('u', q.x, q.y); }
    if (kind === 'plug') await path('plug', [[COL[k.ctl.plug], 0.06], [0, 0], [COL[k.want], 0.06]]);
    if (kind === 'rocks') { await p.waitForFunction(() => [...overload.view.rocks.values()].every(r => r.t > 0.6), { polling: 30 }); for (let i = 0; i < 12; i++) { const r = await p.evaluate(() => overload.view.rockSpots()); if (!r.length) break; await ev('d', r[0].x, r[0].y); await ev('u', r[0].x, r[0].y); await wait(20); } }
    if (kind === 'fix') { let q; // the part floats: on a slow computer the first grab can miss it
      for (let i = 0; i < 5; i++) { q = await p.evaluate(() => overload.view.partSpots()[0]); await ev('d', q.from.x, q.from.y); if (await p.evaluate(() => [...overload.view.parts.values()].some(x => x.held))) break; await ev('u', q.from.x, q.from.y); }
      for (let i = 1; i < 9; i++) await ev('m', q.from.x + (q.to.x - q.from.x) * i / 8, q.from.y + (q.to.y - q.from.y) * i / 8); await ev('u', q.to.x, q.to.y); }
  };
  return { ev, at, tap, work };
}
