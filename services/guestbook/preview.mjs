import http from 'node:http';
import { createReadStream } from 'node:fs';
import { mkdtemp, stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { localGuestbook } from './local.mjs';

const token = process.env.GUESTBOOK_PREVIEW_TOKEN;
if (!/^[A-Za-z0-9_-]{32,128}$/.test(token || '')) throw new Error('Set a local GUESTBOOK_PREVIEW_TOKEN (32–128 characters).');
const root = fileURLToPath(new URL('../../', import.meta.url));
const persist = process.env.GUESTBOOK_PREVIEW_STORE || await mkdtemp(path.join(tmpdir(), 'jiake-guestbook-'));
const prefix = '/_guestbook-api/';
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json',
  '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.gif': 'image/gif', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.xml': 'application/xml',
  // The Story shop fetches local models, GPU textures, and WASM decoders.
  '.gltf': 'model/gltf+json', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm'
};
let origin, runtime;
const server = http.createServer(async (request, response) => {
  const end = (code, message) => response.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' }).end(message);
  if (!origin || !runtime) return end(503, 'Starting local preview');
  if (request.headers.host !== new URL(origin).host) return end(403, 'Loopback preview only');
  try {
    const url = new URL(request.url, origin);
    if (url.origin !== origin) return end(403, 'Loopback preview only');
    if (url.pathname.startsWith(prefix)) {
      const target = new URL(origin);
      target.pathname = '/' + url.pathname.slice(prefix.length);
      target.search = url.search;
      const headers = new Headers(request.headers);
      headers.set('CF-Connecting-IP', request.socket.remoteAddress);
      const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(request.method);
      const result = await runtime.dispatchFetch(target.href, {
        method: request.method, headers, ...(hasBody ? { body: Readable.toWeb(request), duplex: 'half' } : {})
      });
      response.writeHead(result.status, Object.fromEntries(result.headers));
      if (result.body) Readable.fromWeb(result.body).pipe(response);
      else response.end();
      return;
    }
    if (!['GET', 'HEAD'].includes(request.method)) return end(405, 'Method not allowed');
    const relative = decodeURIComponent(url.pathname);
    if (relative.split('/').some(part => part.startsWith('.') || ['node_modules', 'services', 'scripts', 'content'].includes(part))) return end(404, 'Not found');
    let file = path.resolve(root, '.' + relative);
    if (file !== path.resolve(root) && !file.startsWith(path.resolve(root) + path.sep)) return end(404, 'Not found');
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const extension = path.extname(file).toLowerCase();
    if (!mime[extension]) return end(404, 'Not found');
    const { size } = await stat(file);
    response.writeHead(200, { 'Content-Type': mime[extension], 'Content-Length': size, 'Cache-Control': 'no-store' });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).pipe(response);
  } catch (error) {
    if (!response.headersSent) end(error.code === 'ENOENT' ? 404 : 500, 'Preview request failed');
    else response.end();
  }
});
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(Number(process.env.GUESTBOOK_PREVIEW_PORT || 0), '127.0.0.1', resolve);
});
origin = 'http://127.0.0.1:' + server.address().port;
try {
  runtime = await localGuestbook({ origin, ownerToken: token, persist });
} catch (error) {
  server.close();
  throw error;
}
console.log('Local site: ' + origin + '/');
console.log('Guestbook: ' + origin + '/guestbook/?lang=zh');
console.log('Review: ' + origin + '/guestbook/manage/');
const stop = async () => { server.close(); await runtime.dispose(); };
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
