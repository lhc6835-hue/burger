// 정적 파일(index.html, css, js, fonts)을 하나의 Cloudflare Worker 스크립트로 묶는다.
// 사용: node tools/build-worker.mjs > worker.js  →  wrangler deploy 또는 API로 업로드
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2' };
const files = {};
const list = ['index.html', ...['css', 'js', 'fonts'].flatMap((d) => fs.readdirSync(path.join(root, d)).map((f) => `${d}/${f}`))];
for (const rel of list) {
  const ext = path.extname(rel);
  if (!types[ext]) continue;
  const buf = fs.readFileSync(path.join(root, rel));
  files[`/${rel}`] = ext === '.woff2' ? { type: types[ext], b64: buf.toString('base64') } : { type: types[ext], body: buf.toString('utf8') };
}
process.stdout.write(`const FILES = ${JSON.stringify(files)};
const cache = {};
function bytes(p, f) { if (!cache[p]) { const s = atob(f.b64); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); cache[p] = u; } return cache[p]; }
export default {
  async fetch(req) {
    let p = new URL(req.url).pathname;
    if (p.endsWith('/')) p += 'index.html';
    const f = FILES[p];
    if (!f) return new Response('Not found', { status: 404 });
    const cc = p.endsWith('.html') ? 'no-cache' : f.b64 ? 'public, max-age=31536000, immutable' : 'public, max-age=300';
    return new Response(f.b64 ? bytes(p, f) : f.body, { headers: { 'content-type': f.type, 'cache-control': cc } });
  },
};
`);
