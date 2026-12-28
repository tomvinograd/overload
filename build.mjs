// Puts everything (code, 3D library, fonts, style) into one file: docs/index.html
import { build } from 'esbuild'; import { readFileSync, writeFileSync, copyFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false })).outputFiles[0].text;
const range = { latin: 'U+0000-024F,U+2000-22FF', hebrew: 'U+0590-05FF,U+FB1D-FB4F' };
const font = (f, w, s) => `@font-face{font-family:${f[0].toUpperCase() + f.slice(1)};font-weight:${w};font-display:block;unicode-range:${range[s]};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${f}/files/${f}-${s}-${w}-normal.woff2`, 'base64')})}`;
const fonts = [['karantina', 700], ['rubik', 500], ['rubik', 800]].flatMap(([f, w]) => [font(f, w, 'latin'), font(f, w, 'hebrew')]).join('\n');
const html = readFileSync('src/index.html', 'utf8').replace('/*CSS*/', () => fonts + readFileSync('src/style.css', 'utf8')).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
copyFileSync('src/manifest.webmanifest', 'docs/manifest.webmanifest'); writeFileSync('docs/.nojekyll', '');
const sum = createHash('sha256').update(html); for (const f of ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) sum.update(readFileSync('docs/' + f));
sum.update(readFileSync('src/sw.js')); const hash = sum.digest('hex').slice(0, 12);
writeFileSync('docs/index.html', html.replace('/*HASH*/', hash)); writeFileSync('docs/sw.js', readFileSync('src/sw.js', 'utf8').replaceAll('/*HASH*/', hash));
 console.log('docs/index.html', Math.round(html.length / 1024) + ' KB');
