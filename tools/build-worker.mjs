// 정적 파일(index.html, css, js)을 하나의 Cloudflare Worker 스크립트로 묶는다.
// 사용: node tools/build-worker.mjs > worker.js  →  wrangler deploy 또는 API로 업로드
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const files = {};
for (const rel of ['index.html', ...['css', 'js'].flatMap((d) => fs.readdirSync(path.join(root, d)).map((f) => `${d}/${f}`))]) {
  files[`/${rel}`] = { type: types[path.extname(rel)], body: fs.readFileSync(path.join(root, rel), 'utf8') };
}
process.stdout.write(`const FILES = ${JSON.stringify(files)};
export default {
  async fetch(req) {
    let p = new URL(req.url).pathname;
    if (p.endsWith('/')) p += 'index.html';
    const f = FILES[p];
    if (!f) return new Response('Not found', { status: 404 });
    return new Response(f.body, { headers: { 'content-type': f.type, 'cache-control': p.endsWith('.html') ? 'no-cache' : 'public, max-age=300' } });
  },
};
`);
