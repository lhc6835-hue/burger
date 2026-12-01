// Cloudflare Worker 스크립트 생성.
// 텍스트(index.html, css, js)는 스크립트에 직접 담고, 바이너리(폰트, 음원)는 KV(env.ASSETS)에서 꺼내 준다.
// 사용: node tools/build-worker.mjs > worker.js   (배포는 tools/deploy.sh)
import fs from 'fs';
import path from 'path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const TEXT = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
const BIN = { '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
const files = {};
const bins = {};
for (const rel of ['index.html', ...['css', 'js', 'fonts', 'audio'].flatMap((d) => fs.readdirSync(path.join(root, d)).map((f) => `${d}/${f}`))]) {
  const ext = path.extname(rel);
  if (TEXT[ext]) files[`/${rel}`] = { type: TEXT[ext], body: fs.readFileSync(path.join(root, rel), 'utf8') };
  else if (BIN[ext]) bins[`/${rel}`] = BIN[ext];
}
if (process.argv[2] === '--list-binaries') { process.stdout.write(Object.keys(bins).map((p) => p.slice(1)).join('\n') + '\n'); process.exit(0); }
process.stdout.write(`const FILES = ${JSON.stringify(files)};
const BINS = ${JSON.stringify(bins)};
export default {
  async fetch(req, env) {
    let p = new URL(req.url).pathname;
    if (p.endsWith('/')) p += 'index.html';
    const f = FILES[p];
    if (f) return new Response(f.body, { headers: { 'content-type': f.type, 'cache-control': p.endsWith('.html') ? 'no-cache' : 'public, max-age=300' } });
    const type = BINS[p];
    if (!type) return new Response('Not found', { status: 404 });
    const data = await env.ASSETS.get(p.slice(1), 'arrayBuffer');
    if (!data) return new Response('Not found', { status: 404 });
    const headers = { 'content-type': type, 'cache-control': 'public, max-age=86400', 'accept-ranges': 'bytes' };
    const range = req.headers.get('range');
    const m = range && /bytes=(\\d*)-(\\d*)/.exec(range);
    if (m) {
      const size = data.byteLength;
      let start = m[1] === '' ? size - +m[2] : +m[1];
      let end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(+m[2], size - 1);
      if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'content-range': \`bytes */\${size}\` } });
      return new Response(data.slice(start, end + 1), { status: 206, headers: { ...headers, 'content-range': \`bytes \${start}-\${end}/\${size}\` } });
    }
    return new Response(data, { headers });
  },
};
`);
