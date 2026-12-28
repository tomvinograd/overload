import puppeteer from 'puppeteer-core'; import http from 'node:http'; import { readFileSync, mkdirSync } from 'node:fs';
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
