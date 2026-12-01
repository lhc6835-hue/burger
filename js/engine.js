// 픽셀 엔진: 색 버퍼(픽셀) + 빛 버퍼(가산 발광) 두 장에 그리고 마지막에 합성한다.
// pixelfx 가이드라인을 따름: 딱 떨어지는 램프 단계, 4x4 Bayer 디더, 시드 고정 난수, 빛은 부드럽게.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => t * t * (3 - 2 * t);

export const ease = {
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => {
    const c1 = 1.9, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  inQuad: (t) => t * t,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
};

// mulberry32
export class Rng {
  constructor(seed = 1) { this.s = (seed >>> 0) || 0x9e3779b9; }
  next() {
    let t = (this.s += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  chance(p) { return this.next() < p; }
}

export function hash2(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = smooth(x - xi), yf = smooth(y - yi);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s);
  const c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
}

export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export function hex(s) {
  s = s.replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  return parseInt(s, 16);
}
export const H = (arr) => arr.map(hex);
export const cr = (c) => (c >> 16) & 255;
export const cg = (c) => (c >> 8) & 255;
export const cb = (c) => c & 255;
export function mix(a, b, t) {
  t = clamp(t);
  return (
    (Math.round(lerp(cr(a), cr(b), t)) << 16) |
    (Math.round(lerp(cg(a), cg(b), t)) << 8) |
    Math.round(lerp(cb(a), cb(b), t))
  );
}
export function shade(c, k) {
  const f = (v) => clamp(Math.round(v * k), 0, 255);
  return (f(cr(c)) << 16) | (f(cg(c)) << 8) | f(cb(c));
}
export function mixRamp(r1, r2, t) { return r1.map((c, i) => mix(c, r2[Math.min(i, r2.length - 1)], t)); }
// 키프레임 램프 사이를 연속 보간 (값 v, 키 위치 keys)
export function rampAt(ramps, keys, v) {
  if (v <= keys[0]) return ramps[0];
  for (let i = 1; i < keys.length; i++) {
    if (v <= keys[i]) return mixRamp(ramps[i - 1], ramps[i], (v - keys[i - 1]) / (keys[i] - keys[i - 1]));
  }
  return ramps[ramps.length - 1];
}
export const pickStep = (ramp, s) => ramp[clamp(Math.round(s), 0, ramp.length - 1)];

export class Frame {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.c = new Uint8ClampedArray(w * h * 4);
    this.l = new Float32Array(w * h * 3);
    this.ox = 0; this.oy = 0;
  }
  clear() { this.c.fill(0); this.l.fill(0); }
  _i(x, y) {
    const X = Math.floor(x + this.ox), Y = Math.floor(y + this.oy);
    if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return -1;
    return Y * this.w + X;
  }
  px(x, y, c) {
    const i = this._i(x, y);
    if (i < 0) return;
    const j = i * 4;
    this.c[j] = (c >> 16) & 255; this.c[j + 1] = (c >> 8) & 255; this.c[j + 2] = c & 255; this.c[j + 3] = 255;
  }
  // 디더 알파 (Bayer)
  dot(x, y, c, a = 1) {
    if (a <= 0) return;
    const X = Math.floor(x + this.ox), Y = Math.floor(y + this.oy);
    if (a >= 1 || a > BAYER[((Y & 3) << 2) | (X & 3)]) this.px(x, y, c);
  }
  // 진짜 반투명
  blend(x, y, c, a) {
    if (a <= 0) return;
    const i = this._i(x, y);
    if (i < 0) return;
    const j = i * 4;
    a = clamp(a);
    const da = this.c[j + 3] / 255;
    const oa = a + da * (1 - a);
    if (oa <= 0) return;
    const f = (src, dst) => (src * a + dst * da * (1 - a)) / oa;
    this.c[j] = f((c >> 16) & 255, this.c[j]);
    this.c[j + 1] = f((c >> 8) & 255, this.c[j + 1]);
    this.c[j + 2] = f(c & 255, this.c[j + 2]);
    this.c[j + 3] = oa * 255;
  }
  alpha(x, y) { const i = this._i(x, y); return i < 0 ? 0 : this.c[i * 4 + 3] / 255; }
  rect(x, y, w, h, c, a = 1) {
    for (let yy = Math.floor(y); yy < Math.floor(y + h); yy++)
      for (let xx = Math.floor(x); xx < Math.floor(x + w); xx++) a >= 1 ? this.px(xx, yy, c) : this.dot(xx, yy, c, a);
  }
  hline(x0, x1, y, c, a = 1) { for (let x = Math.floor(x0); x <= Math.floor(x1); x++) this.dot(x, y, c, a); }
  // c: 색 또는 (nx, ny, x, y) => 색|null   (nx, ny = 타원 안 정규화 좌표 -1..1)
  ellipse(cx, cy, rx, ry, c, a = 1) {
    if (rx <= 0 || ry <= 0) return;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const ny = (y + 0.5 - cy) / ry;
      if (ny < -1 || ny > 1) continue;
      const half = rx * Math.sqrt(1 - ny * ny);
      for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
        const nx = (x + 0.5 - cx) / rx;
        if (nx * nx + ny * ny > 1) continue;
        const col = typeof c === 'function' ? c(nx, ny, x, y) : c;
        if (col == null) continue;
        a >= 1 ? this.px(x, y, col) : this.dot(x, y, col, a);
      }
    }
  }
  // 반투명 원 (연기, 김) — 가장자리 1px은 더 옅게
  disc(cx, cy, r, c, a) {
    if (r <= 0.3 || a <= 0.01) return;
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d > r) continue;
        this.blend(x, y, c, d > r - 1 ? a * 0.5 : a);
      }
  }
  line(x0, y0, x1, y1, c, a = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const col = typeof c === 'function' ? c(u) : c;
      const al = typeof a === 'function' ? a(u) : a;
      this.dot(lerp(x0, x1, u), lerp(y0, y1, u), col, al);
    }
  }
  light(x, y, c, k) {
    const i = this._i(x, y);
    if (i < 0) return;
    const j = i * 3;
    this.l[j] += (cr(c) / 255) * k; this.l[j + 1] += (cg(c) / 255) * k; this.l[j + 2] += (cb(c) / 255) * k;
  }
  // 둥근 빛 웅덩이 (sy로 납작하게)
  glow(cx, cy, r, c, k, sy = 1) {
    if (k <= 0 || r <= 0) return;
    const R = cr(c) / 255, G = cg(c) / 255, B = cb(c) / 255;
    const ry = r * sy;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d >= 1) continue;
        const f = (1 - Math.sqrt(d));
        const i = this._i(x, y);
        if (i < 0) continue;
        const kk = f * f * k, j = i * 3;
        this.l[j] += R * kk; this.l[j + 1] += G * kk; this.l[j + 2] += B * kk;
      }
  }
}

// 색 위에 빛을 더해 ImageData로. bg가 null이면 투명 배경 유지.
export function composite(f, data, bg = null) {
  const n = f.w * f.h, c = f.c, l = f.l;
  const br = bg == null ? 0 : cr(bg), bgg = bg == null ? 0 : cg(bg), bbb = bg == null ? 0 : cb(bg);
  for (let i = 0; i < n; i++) {
    const j = i * 4, k = i * 3;
    const a = c[j + 3] / 255;
    let r, g, b, al;
    if (bg == null) {
      r = c[j]; g = c[j + 1]; b = c[j + 2]; al = a;
      const lm = Math.max(l[k], l[k + 1], l[k + 2]);
      if (lm > 0 && a < 1) {
        // 투명 위 빛: 빛 색으로 살짝 보이게
        const la = clamp(lm * 0.9);
        const na = a + la * (1 - a);
        if (na > 0) {
          r = (r * a + 255 * l[k] / lm * la * (1 - a)) / na;
          g = (g * a + 255 * l[k + 1] / lm * la * (1 - a)) / na;
          b = (b * a + 255 * l[k + 2] / lm * la * (1 - a)) / na;
        }
        al = na;
      }
    } else {
      r = br + (c[j] - br) * a; g = bgg + (c[j + 1] - bgg) * a; b = bbb + (c[j + 2] - bbb) * a; al = 1;
    }
    data[j] = r + l[k] * 255;
    data[j + 1] = g + l[k + 1] * 255;
    data[j + 2] = b + l[k + 2] * 255;
    data[j + 3] = al * 255;
  }
}

// 캔버스 하나에 프레임을 붙여 그리는 도우미
export class Screen {
  constructor(canvas, w, h) {
    this.cv = canvas;
    canvas.width = w; canvas.height = h;
    this.ctx = canvas.getContext('2d');
    this.img = this.ctx.createImageData(w, h);
    this.f = new Frame(w, h);
  }
  present(bg = 0) {
    composite(this.f, this.img.data, bg);
    this.ctx.putImageData(this.img, 0, 0);
  }
}

// 프레임을 새 캔버스로 (아이콘용)
export function frameToCanvas(f, canvas) {
  canvas = canvas || document.createElement('canvas');
  canvas.width = f.w; canvas.height = f.h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(f.w, f.h);
  composite(f, img.data, null);
  ctx.putImageData(img, 0, 0);
  return canvas;
}
