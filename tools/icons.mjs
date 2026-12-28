// Draws the app icon (the pump button from the console) into docs/. Run: node tools/icons.mjs
import puppeteer from 'puppeteer-core';
const stripes = Array.from({ length: 16 }, (_, i) => `<path d="M${-420 + i * 74} 512L${92 + i * 74} 0h36L${-384 + i * 74} 512z" fill="#26221c"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><defs><clipPath id="c"><circle cx="256" cy="256" r="196"/></clipPath>
<radialGradient id="r" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#ff7a62"/><stop offset=".4" stop-color="#e93423"/><stop offset="1" stop-color="#a5150c"/></radialGradient></defs>
<rect width="512" height="512" fill="#d8ceb6"/><g clip-path="url(#c)"><rect width="512" height="512" fill="#f2b51d"/>${stripes}</g>
<circle cx="256" cy="256" r="146" fill="#1b1814"/><ellipse cx="256" cy="262" rx="124" ry="124" fill="#7d0f08"/><circle cx="256" cy="246" r="124" fill="url(#r)"/><ellipse cx="214" cy="194" rx="34" ry="22" transform="rotate(-32 214 194)" fill="#fff" opacity=".6"/></svg>`;
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true }), p = await b.newPage();
for (const [n, s] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) { await p.setViewport({ width: 900, height: 900 }); await p.setContent(`<style>*{margin:0}svg{display:block}div{width:${s}px;height:${s}px}</style><div>${svg}</div>`); await p.screenshot({ path: `docs/${n}.png`, clip: { x: 0, y: 0, width: s, height: s } }); }
await b.close();
