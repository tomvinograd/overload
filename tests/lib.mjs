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
const LV = { jam: 1, surge: 1, rocks: 1, virus: 2, leak: 2, breach: 2, blackout: 3, meltdown: 3, breakup: 3 };
export async function pick(p, key) { await wait(500); await p.click(`[data-hard="${LV[key]}"]`); await wait(300); await p.click(`[data-pick=${key}]`); }
