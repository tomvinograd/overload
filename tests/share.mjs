// The menu's share button: the phone's share list, closing it, a copied link, and the link in writing when nothing else works. The menu still fits.
import { open, wait } from './lib.mjs'; import assert from 'node:assert';
const URL = 'https://tomvinograd.github.io/overload/', t = await open([[375, 667, 1], [390, 844, 1], [667, 375, 1], [844, 390, 1], [1280, 800]]), names = ['small', 'port', 'smallland', 'land', 'desk'];
const fake = (p, share, copy) => p.evaluate((share, copy) => { window.shared = []; window.copied = [];
  Object.defineProperty(navigator, 'share', { configurable: true, value: share && (async d => { shared.push(d); if (share !== 'ok') throw new DOMException('no', share); }) });
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async s => { if (!copy) throw Error('no'); copied.push(s); } } }); }, share, copy);
const state = p => p.evaluate(() => ({ shared, copied, label: document.querySelector('#tell').textContent, help: document.querySelector('#installhelp').textContent }));
for (const [i, p] of t.pages.entries()) {
  for (const hidden of [false, true]) { await p.evaluate(h => { document.querySelector('#install').hidden = h; }, hidden); await wait(200); await p.screenshot({ path: `tests/out/share-${names[i]}${hidden ? '-installed' : ''}.png` });
    console.log(names[i], hidden ? 'installed' : 'not installed', 'menu scrolls:', await p.$eval('#menu', e => e.scrollHeight > e.clientHeight + 1)); }
  const touch = i < 4, press = async () => { await p[touch ? 'tap' : 'click']('#tell'); await wait(150); return state(p); }; let s;
  await fake(p, 'ok', true); s = await press();
  if (touch) { assert.equal(s.shared[0].url, URL); assert.equal(s.copied.length, 0); await fake(p, 'AbortError', true); s = await press(); assert.equal(s.copied.length, 0); assert.equal(s.label, 'Share the game'); await fake(p, 'NotAllowedError', true); s = await press(); }
  assert.deepEqual(s.copied, [URL]); assert.equal(s.label, 'Link copied'); await wait(2100); assert.equal((await state(p)).label, 'Share the game');
  await fake(p, null, false); s = await press(); assert(s.help.includes(URL));
}
assert.deepEqual(t.errors, []); console.log('share ok'); await t.close();
