// UI용 픽셀 아트: 9-slice 프레임, 아이콘, 벽 타일. 전부 코드로 그려서 CSS에 주입한다.
import { Frame, frameToCanvas, hex, hash2, mix, shade } from './engine.js';

const PAL = {
  k: '#140b06', K: '#2a1608', w: '#ffffff', c: '#f4e2b8', C: '#c9a878',
  y: '#ffd23f', Y: '#fff2a0', o: '#f59a12', O: '#b8640a',
  r: '#e0402c', R: '#8a1e12', p: '#ff8a70',
  b: '#8a5a33', B: '#4a2a14', t: '#b87a44',
  g: '#a4aab4', G: '#4a4f5a', l: '#dde1e7', d: '#2a2d35',
  n: '#5fd38a', N: '#2a7a44', s: '#4d9dff',
};

// ── 아이콘 (문자 = 팔레트, '.' = 투명) ──
const ICONS = {
  coin: [
    '..kkkkk..',
    '.kYYYyyk.',
    'kYYyyyyok',
    'kYyyOOyok',
    'kyyyOyyok',
    'kyyyOyyok',
    'kyyOOOyok',
    '.kyooook.',
    '..kkkkk..',
  ],
  flame: [
    '.....k.....',
    '....kok....',
    '....kok.k..',
    '...koyokok.',
    '..kooyookk.',
    '.kooyYyook.',
    '.koyYYYyok.',
    '.koyYwYyok.',
    '.koyYYYyok.',
    '..kooyyok..',
    '...kkkkk...',
  ],
  shop: [
    '.kkkkkkkkk.',
    'krrwwrrwwrk',
    'krrwwrrwwrk',
    'kkkkkkkkkkk',
    '.kcckkkcck.',
    '.kcckBkcck.',
    '.kcckBkcck.',
    '.kcckBkcck.',
    '.kkkkkkkkk.',
  ],
  book: [
    '.kkkkkkkk..',
    'kRrrrrrrrk.',
    'kRrYYYYrrk.',
    'kRrrrrrrrk.',
    'kRrrYYrrrk.',
    'kRrrrrrrrk.',
    'kRrrrrrrrk.',
    'kRkkkkkkkkk',
    'kRccccccck.',
    '.kkkkkkkkk.',
  ],
  sound: [
    '....k......',
    '...kk...k..',
    'kkkgk.k..k.',
    'kllgk..k.k.',
    'kllgk..k.k.',
    'kkkgk.k..k.',
    '...kk...k..',
    '....k......',
  ],
  mute: [
    '....k......',
    '...kk......',
    'kkkgk.r...r',
    'kllgk..r.r.',
    'kllgk...r..',
    'kkkgk..r.r.',
    '...kk.r...r',
    '....k......',
  ],
  lock: [
    '..kkkkk..',
    '.kk...kk.',
    '.k.....k.',
    'kkkkkkkkk',
    'kyyyyyyok',
    'kyyykyyok',
    'kyyykyyok',
    'kyyyyyyok',
    'kkkkkkkkk',
  ],
  thermo: [
    '...kkk...',
    '...kwk...',
    '...kwk...',
    '...krk...',
    '...krk...',
    '...krk...',
    '..kkrkk..',
    '.krrprrk.',
    '.krRrrrk.',
    '..kkkkk..',
  ],
  grate: [
    '.kkkkkkk....',
    'kGgGgGgGk...',
    'kGGGGGGGk...',
    'kGgGgGgGkkkk',
    'kGGGGGGGkbbk',
    'kGgGgGgGkkkk',
    'kGGGGGGGk...',
    '.kkkkkkk....',
  ],
  up: [
    '...k...',
    '..kwk..',
    '.kwwwk.',
    'kwwwwwk',
    'kkkwkkk',
    '..kwk..',
    '..kkk..',
  ],
  x: [
    'kk...kk',
    'kwk.kwk',
    '.kwkwk.',
    '..kwk..',
    '.kwkwk.',
    'kwk.kwk',
    'kk...kk',
  ],
  check: [
    '......kk',
    '.....knk',
    'kk..knk.',
    'knkknk..',
    '.knnk...',
    '..kk....',
  ],
  flip: [
    '..kkkk...',
    '.kwwwwk..',
    'kwk..kwk.',
    'kk....kwk',
    '.....kwwk',
    'kwwk.....',
    'kwk....kk',
    '.kwk..kwk',
    '..kwwwwk.',
    '...kkkk..',
  ],
  star: [
    '....k....',
    '...kyk...',
    'kkkyYykkk',
    'kyyyYyyyk',
    '.kyyyyyk.',
    '..kyyyk..',
    '.kyykyyk.',
    '.kyk.kyk.',
    '.kk...kk.',
  ],
  music: [
    '...kkkkkk',
    '...kyyyyk',
    '...kykkkk',
    '...kyk...',
    '...kyk...',
    '.kkkyk...',
    'kyyyyk...',
    'kyyyyk...',
    '.kkkk....',
  ],
  musicoff: [
    'r..kkkkkk',
    '.r.kgggok',
    '..rkgkkkk',
    '...rgk...',
    '...krk...',
    '.kkkgr...',
    'kggggkr..',
    'kggggk.r.',
    '.kkkk...r',
  ],
  trash: [
    '..kkkk..',
    'kkkkkkkk',
    '.kglglk.',
    '.kglglk.',
    '.kglglk.',
    '.kglglk.',
    '..kkkk..',
  ],
};

function drawMap(rows) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const f = new Frame(w, h);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.' && PAL[ch]) f.px(x, y, hex(PAL[ch])); }));
  return f;
}

// ── 프레임 ── rings: [[위/왼쪽 색, 아래/오른쪽 색], ...] 바깥부터. notch: 모서리 깎기
function frame(rings, fill, { notch = true, inner = 2 } = {}) {
  const n = rings.length, size = n * 2 + inner;
  const f = new Frame(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.min(x, y, size - 1 - x, size - 1 - y);
      let c;
      if (d >= n) c = fill;
      else {
        const [tl, br] = rings[d];
        c = (y === d && x < size - 1 - d) || (x === d && y < size - 1 - d) ? tl : br;
      }
      if (notch) {
        const cx = x === 0 || x === size - 1, cy = y === 0 || y === size - 1;
        if (cx && cy) continue;
        const ix = x === 1 || x === size - 2, iy = y === 1 || y === size - 2;
        if (ix && iy && n >= 2) c = rings[0][0];
      }
      if (c == null) continue;
      f.px(x, y, typeof c === 'string' ? hex(c) : c);
    }
  return { f, n };
}

const K = '#140b06';
export const FRAMES = {
  panel: frame([[K, K], ['#7a5232', '#2a170b'], ['#4a2e1a', '#4a2e1a']], '#3a2415'),
  inset: frame([[K, K], ['#0d0704', '#6b4a2e']], '#1d120b'),
  well: frame([[K, K], ['#0b0604', '#4a3222']], '#140c07'),
  btn: frame([[K, K], ['#fff3a8', '#b8640a'], ['#ffd84e', '#e88d10']], '#ffc23a'),
  btnDown: frame([[K, K], ['#b8640a', '#ffe17a'], ['#e88d10', '#ffd84e']], '#f2ad28'),
  dark: frame([[K, K], ['#7a5a42', '#1c100a']], '#4a3324'),
  darkDown: frame([[K, K], ['#1c100a', '#6a4a34']], '#3e2a1d'),
  fire: frame([[K, K], ['#ffb08a', '#8a1e12']], '#d9482c'),
  fireDown: frame([[K, K], ['#8a1e12', '#ff9a78']], '#c23c22'),
  tabOn: frame([[K, K], ['#fff3a8', '#b8640a']], '#ffc23a'),
  card: frame([[K, K], ['#5f402a', '#22140b']], '#2e1d12'),
  paper: frame([[K, K], ['#fffaf0', '#b89a6a']], '#f2e2c0'),
  gold: frame([[K, K], ['#ffe78a', '#a8680e'], [K, K], ['#5a3a22', '#2a170b']], '#2c1b10'),
  chip: frame([[K, K], ['#5a3c26', '#1c100a']], '#2a1a10', { inner: 1 }),
};
export const GRADE_HEX = ['#a9b4c2', '#5fd38a', '#4d9dff', '#b06bff', '#ffb02e', '#ff4f7b'];
GRADE_HEX.forEach((g, i) => {
  const c = hex(g);
  FRAMES[`g${i}`] = frame([[K, K], [mix(c, 0xffffff, 0.35), shade(c, 0.45)]], '#2a1a10');
  FRAMES[`gs${i}`] = frame([[K, K], [mix(c, 0xffffff, 0.35), shade(c, 0.45)]], mix(c, 0x2a1a10, 0.78), { inner: 1 });
});

// ── 벽 타일 (배경) ──
function wallTile() {
  const w = 32, h = 16, f = new Frame(w, h);
  const T = ['#24150d', '#2b1a10', '#331f13', '#3c2517'].map(hex);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const row = y < 8 ? 0 : 1;
      const bx = (x + (row ? 8 : 0)) % 16, by = y % 8;
      let c;
      if (by === 7 || bx === 15) c = hex('#160d08');
      else {
        let st = 1.6 + (by === 0 ? 1 : 0) + (bx === 0 ? 0.6 : 0) - (by === 6 ? 0.8 : 0) + (hash2((x + (row ? 8 : 0)) >> 4, y >> 3, 3) - 0.5) * 0.8;
        c = T[Math.max(0, Math.min(3, Math.round(st)))];
      }
      f.px(x, y, c);
    }
  return f;
}

const url = (f) => frameToCanvas(f).toDataURL();

export function installUiArt() {
  const css = [];
  const U = 3, Um = 2;
  for (const [name, { f, n }] of Object.entries(FRAMES)) {
    const u = url(f);
    css.push(`.f-${name}{border-style:solid;border-color:transparent;border-width:${n * U}px;border-image:url(${u}) ${n} fill / ${n * U}px stretch;}`);
    css.push(`@media (max-width:760px){.f-${name}{border-width:${n * Um}px;border-image-width:${n * Um}px;}}`);
  }
  // 눌림 상태
  css.push(`.f-btn:not(:disabled):active,.f-btn.down{border-image-source:url(${url(FRAMES.btnDown.f)})}`);
  css.push(`.f-dark:not(:disabled):active,.f-dark.down{border-image-source:url(${url(FRAMES.darkDown.f)})}`);
  css.push(`.f-fire:not(:disabled):active{border-image-source:url(${url(FRAMES.fireDown.f)})}`);
  for (const [name, rows] of Object.entries(ICONS)) {
    const f = drawMap(rows);
    css.push(`.i-${name}{background-image:url(${url(f)});--w:${f.w};--h:${f.h};}`);
  }
  css.push(`.bg{background-image:url(${url(wallTile())});}`);
  const st = document.createElement('style');
  st.textContent = css.join('\n');
  document.head.appendChild(st);
}

export function icon(name, scale = 2, cls = '') {
  return `<i class="ico i-${name} ${cls}" style="--s:${scale}" aria-hidden="true"></i>`;
}

export function setFavicon(canvas) {
  let l = document.querySelector('link[rel=icon]');
  if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const s = Math.floor(64 / Math.max(canvas.width, canvas.height));
  ctx.drawImage(canvas, (64 - canvas.width * s) / 2, (64 - canvas.height * s) / 2, canvas.width * s, canvas.height * s);
  l.href = c.toDataURL();
}
