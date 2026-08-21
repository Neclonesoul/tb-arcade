import { access, readFile, readdir, rm, stat } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = new URL('../dist/', import.meta.url).pathname;
for (const path of ['chunks', 'pages', '_noop-middleware.mjs', 'noop-entrypoint.mjs', 'renderers.mjs']) await rm(join(root, path), { recursive: true, force: true });
const required = [
  'index.html', '404.html', 'about/index.html', 'offline/index.html', 'challenge/index.html', 'weekly/index.html', 'player/index.html', 'achievements/index.html', 'downloads/index.html', 'whats-new/index.html',
  'games/void-drop/index.html', 'games/reactor/index.html', 'games/signal/index.html',
  'games/stack-01/index.html', 'games/lane-90/index.html', 'games/orbit/index.html',
  'manifest.webmanifest', 'sw.js', 'robots.txt', 'sitemap.xml', 'favicon.svg',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'og/tb-arcade-og.png', 'qr-games-tysonbarnes.svg'
];
const failures = [];
for (const file of required) { try { await access(join(root, file)); } catch { failures.push(`missing ${file}`); } }

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const output = [];
  for (const entry of entries) output.push(...(entry.isDirectory() ? await walk(join(directory, entry.name)) : [join(directory, entry.name)]));
  return output;
}
const files = await walk(root);
const textFiles = files.filter((file) => /\.(?:html|js|css|json|webmanifest|xml|txt)$/.test(file));
const forbidden = /localhost|workers\.dev|unpkg\.com|jsdelivr\.net|fonts\.googleapis\.com/;
for (const file of textFiles) { if (forbidden.test(await readFile(file, 'utf8'))) failures.push(`forbidden production reference in ${relative(root, file)}`); }
if (files.some((file) => file.endsWith('.map'))) failures.push('production source map present');
if (files.some((file) => file.endsWith('.mjs'))) failures.push('server module present in static output');
const sw = await readFile(join(root, 'sw.js'), 'utf8');
for (const route of ['/games/void-drop/', '/games/reactor/', '/games/signal/', '/games/stack-01/', '/games/lane-90/', '/games/orbit/']) if (!sw.includes(route)) failures.push(`service worker omitted ${route}`);
const manifest = JSON.parse(await readFile(join(root, 'manifest.webmanifest'), 'utf8'));
if (manifest.display !== 'standalone' || manifest.start_url !== '/' || !Array.isArray(manifest.icons) || manifest.icons.length < 3) failures.push('invalid install manifest');
if (!manifest.shortcuts?.some((shortcut) => shortcut.url === '/challenge/')) failures.push('manifest omitted daily shortcut');
const bytes = (await Promise.all(files.map((file) => stat(file)))).reduce((sum, value) => sum + value.size, 0);
if (failures.length) { console.error(failures.join('\n')); process.exitCode = 1; }
else console.log(`build audit: PASS / ${files.length} files / ${bytes} bytes / 6 game routes`);
