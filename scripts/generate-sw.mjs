import { createHash } from 'node:crypto';
import { access, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import pkg from '../package.json' with { type: 'json' };

const root = new URL('../dist/', import.meta.url).pathname;
await access(join(root, 'index.html'));
const serverArtifacts = ['chunks', 'pages', '_noop-middleware.mjs', 'noop-entrypoint.mjs', 'renderers.mjs'];
for (let pass = 0; pass < 4; pass += 1) {
  for (const path of serverArtifacts) await rm(join(root, path), { recursive: true, force: true });
  if (pass < 3) await new Promise((resolve) => setTimeout(resolve, 100));
}
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => entry.isDirectory() ? walk(join(directory, entry.name)) : join(directory, entry.name)));
  return nested.flat();
}
const files = (await walk(root)).filter((file) => !file.endsWith(`${sep}sw.js`) && !file.endsWith(`${sep}_headers`) && !file.endsWith('.map'));
const urls = files.map((file) => `/${relative(root, file).split(sep).join('/')}`).map((url) => url.endsWith('/index.html') ? url.slice(0, -10) : url === '/index.html' ? '/' : url);
const unique = [...new Set(urls)].sort();
const hash = createHash('sha256');
for (const file of files) hash.update(await readFile(file));
const cacheName = `tb-arcade-${pkg.version}-${hash.digest('hex').slice(0, 10)}`;
const source = `const CACHE=${JSON.stringify(cacheName)};const PRECACHE=${JSON.stringify(unique)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(PRECACHE))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('tb-arcade-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET')return;const url=new URL(request.url);if(url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;if(request.mode==='navigate'){event.respondWith(fetch(request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy));return response}).catch(async()=>await caches.match(request)||await caches.match(url.pathname)||(/^\/challenge\/\d{4}-\d{2}-\d{2}/.test(url.pathname)?await caches.match('/challenge/'):undefined)||await caches.match('/offline/')||Response.error()));return}event.respondWith(caches.match(request).then(hit=>hit||fetch(request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(request,copy))}return response}).catch(()=>Response.error())))});`;
await writeFile(join(root, 'sw.js'), source);
console.log(`service worker: ${unique.length} assets / ${cacheName}`);
