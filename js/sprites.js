// 재료 스프라이트를 코드로 직접 그린다. 좌상단 광원, 딱 떨어지는 램프 단계, 1px 디테일.
import { H, hex, hash2, clamp, mix, shade, rampAt, pickStep, lerp, TAU, Frame, Rng, frameToCanvas } from './engine.js';
import { INGS } from './data.js';

// ── 팔레트 (어두움 → 밝음) ──
const P = {
  crust: H(['#4a2008', '#7c3a12', '#b4621f', '#dc9236', '#f4c26a', '#fde2a2']),
  brioche: H(['#3d1504', '#70300c', '#ab5616', '#d9862a', '#f3b448', '#ffe08a']),
  squid: H(['#08080c', '#15151d', '#24242f', '#363646', '#4f4f64', '#74748c']),
  pretzel: H(['#1f0c03', '#3d1b08', '#62300f', '#8a4a1a', '#b16a2c', '#d18e48']),
  crumbRaw: H(['#c9ac78', '#e2c995', '#f2e2b8', '#fbf2d8']),
  crumbToast: H(['#a8702c', '#cf9442', '#e6b866', '#f5d796']),
  crumbGold: H(['#7c4410', '#a8621c', '#cf8a2e', '#eab152']),
  crumbBurnt: H(['#120a06', '#24150c', '#3a2414', '#563820']),
  sesame: H(['#b48a52', '#f2e2be', '#fffaf0']),
  // 패티 굽기 키프레임
  beefRaw: H(['#4c0f1c', '#7e1f30', '#b53c4f', '#e06a7a', '#f6a3ad']),
  beefRare: H(['#36150f', '#62271b', '#8e3f2b', '#b8634a', '#d98e72']),
  beefMed: H(['#28160c', '#4b2b17', '#714424', '#966236', '#b8834e']),
  beefWell: H(['#1b0f08', '#341e10', '#52311b', '#704727', '#8e6038']),
  beefBurnt: H(['#090706', '#141010', '#211a17', '#33281f', '#4d3c2e']),
  chickRaw: H(['#7d4b45', '#b37a70', '#dba79a', '#f1cbbd', '#fbe6dc']),
  chickCook: H(['#5e300c', '#9a5418', '#cf8a2c', '#efb64e', '#fde08a']),
  chickWell: H(['#40200a', '#713a10', '#a45f1d', '#cc8630', '#e6a94a']),
  chickBurnt: H(['#0b0806', '#19110c', '#2a1d13', '#3e2c1c', '#57402a']),
  cheddar: H(['#a1460a', '#d06c12', '#f0951e', '#ffbf3a', '#ffe07a']),
  blue: H(['#6f7890', '#a9b0bf', '#d6d9df', '#eff0ef', '#fffef8']),
  lettuce: H(['#174a14', '#257a1f', '#3fa533', '#73cc4a', '#b7ec7c']),
  tomato: H(['#5a0c10', '#9a1a1c', '#d0322a', '#f05e44', '#ff9a7c']),
  onion: H(['#4a1f4f', '#7a3a7e', '#b170ae', '#dcb0d6', '#f7e8f4']),
  pickle: H(['#203a0e', '#3d6418', '#64922c', '#97c052', '#d1e894']),
  bacon: H(['#4e130c', '#8a2a1a', '#b84a2c', '#e2a080', '#f6d6bc']),
  eggW: H(['#b7ad98', '#d9d2c0', '#efeadc', '#fbf9f2', '#ffffff']),
  yolk: H(['#b05006', '#e07e0e', '#ffad22', '#ffd056', '#fff0a8']),
  mushroom: H(['#2e1a10', '#56351f', '#80573a', '#ad8562', '#d6b894']),
  jalapeno: H(['#123a0e', '#215e18', '#378a28', '#62b444', '#a2dc78']),
  avocado: H(['#1d2a0a', '#3c5214', '#7a9a2a', '#b2cc4e', '#e2ee9a']),
  pineapple: H(['#7a4806', '#c0820e', '#eab21e', '#ffd84a', '#fff29a']),
  ring: H(['#5a2a0a', '#94511a', '#c9822e', '#eeb050', '#ffd98a']),
  kimchi: H(['#5a1209', '#9c2a12', '#d4481e', '#f27a3c', '#ffb07a']),
  truffle: H(['#0c0807', '#1d1410', '#302219', '#4a372a', '#6e5640']),
  gold: H(['#7a540c', '#c08f1c', '#f0c232', '#ffe266', '#fff8c8']),
};
const SAUCE = {
  ketchup: H(['#6e0608', '#b3121a', '#e2302c', '#ff6a54']),
  mustard: H(['#8a5a00', '#d09a00', '#f6c814', '#fff070']),
  mayo: H(['#b9b09a', '#ddd6c2', '#f4f0e4', '#ffffff']),
  bbq: H(['#1e0904', '#3e1408', '#64240e', '#8e3c1a']),
  sriracha: H(['#6a1606', '#b6300e', '#ea5420', '#ff8c54']),
};
const OUT = hex('#1a0f0a'); // 공통 외곽선

export function crumbRamp(t) {
  return rampAt([P.crumbRaw, P.crumbToast, P.crumbGold, P.crumbBurnt], [0.05, 0.3, 0.58, 0.92], t);
}
// 탄 다음 단계: 불붙음(검붉게) → 숯(새까맣게) → 재(회색)
const CHAR = H(['#040303', '#0b0908', '#151110', '#211b18', '#2f2722']);
const FIRE_BLK = H(['#0c0604', '#1d0d07', '#2e170c', '#452414', '#5e331c']);
const ASH = H(['#4a4542', '#6a6461', '#8c8682', '#aea8a3', '#cfcac5']);
export function pattyRamp(k, v) {
  if (k === 'chicken') return rampAt([P.chickRaw, P.chickCook, P.chickWell, P.chickBurnt, FIRE_BLK, CHAR, ASH], [0.08, 0.45, 0.7, 0.95, 1.15, 1.45, 1.9], v);
  return rampAt([P.beefRaw, P.beefRare, P.beefMed, P.beefWell, P.beefBurnt, FIRE_BLK, CHAR, ASH], [0.05, 0.24, 0.46, 0.7, 0.95, 1.15, 1.45, 1.9], v);
}
// 숯 단계의 균열이 얼마나 빛나는지 (0..1)
export const emberGlow = (v) => clamp((v - 1.2) / 0.15) * (1 - clamp((v - 1.62) / 0.2));
// 재 단계에서 얼마나 쪼그라드는지 (0..1)
export const ashShrink = (v) => clamp((v - 1.65) / 0.35);
const CRACK = H(['#7a1a06', '#c8400e', '#ff7a24', '#ffc14a']);
const crustOf = (k) => P[k === 'sesame' ? 'crust' : k] || P.crust;

// ── 공통: 옆면 슬랩 ──
// cx 중심, yb 아래 끝(포함 안 함), w 너비, h 높이. 좌상단에서 빛이 온다.
function slab(f, cx, yb, w, h, ramp, o = {}) {
  const n = ramp.length, top = yb - h, hw = w / 2;
  const seed = o.seed || 0;
  for (let y = 0; y < h; y++) {
    let inset = 0;
    if (o.round) {
      const dTop = y, dBot = h - 1 - y;
      const d = Math.min(o.roundTop === false ? 99 : dTop, o.roundBot === false ? 99 : dBot);
      inset = d === 0 ? o.round : d === 1 && o.round > 1 ? 1 : 0;
    }
    const x0 = Math.round(cx - hw + inset), x1 = Math.round(cx + hw - inset) - 1;
    for (let x = x0; x <= x1; x++) {
      if (o.bump) {
        const bt = hash2(x, 1, seed) < o.bump;
        if ((y === 0 && bt) || (y === h - 1 && hash2(x, 2, seed) < o.bump)) continue;
      }
      const u = (x - x0) / Math.max(1, x1 - x0), v = y / Math.max(1, h - 1);
      let s = (o.base ?? (n - 1) * 0.55) + (0.5 - u) * (o.lx ?? 1.4) + (0.5 - v) * (o.ly ?? 1.8);
      if (o.noise) s += (hash2(x, y, seed + 9) - 0.5) * o.noise;
      let c;
      if (x === x0 || x === x1 || (y === h - 1 && o.outline !== false)) c = o.edge ?? ramp[0];
      else c = pickStep(ramp, s);
      if (o.fn) { const r = o.fn(x, y, u, v, c, s); if (r === null) continue; if (r !== undefined) c = r; }
      f.px(x, top + y, c);
    }
  }
}

// ── 레이어 높이 ──
const HEIGHT = {
  bot: 7, top: 12, mid: 5,
  beef: 6, chicken: 6, wagyu: 7,
  cheddar: 2, blue: 3, lettuce: 3, tomato: 3, onion: 2, pickle: 2, bacon: 3, egg: 4, mushroom: 3,
  jalapeno: 2, avocado: 3, pineapple: 3, onionring: 4, kimchi: 3, truffle: 2, gold: 1,
  ketchup: 1, mustard: 1, mayo: 1, bbq: 1, sriracha: 1,
};
export const layerH = (L) => (L.r ? HEIGHT[L.r] : SCATTER[L.k] ? scatterLayout(L, 44).h : HEIGHT[L.k]);

// ── 흩뿌림 재료: 조각 개수, 크기, 위치가 넣을 때마다 달라지고, 겹친 조각은 옆 조각 위에 얹힌다 ──
// n: 조각 개수 범위, pw: 조각 기본 너비(44px 기준), h: 조각 두께
const SCATTER = {
  tomato: { n: [2, 3], pw: 13, h: 3 },
  onion: { n: [3, 5], pw: 9, h: 2 },
  pickle: { n: [2, 4], pw: 10, h: 2 },
  mushroom: { n: [2, 4], pw: 11, h: 3 },
  jalapeno: { n: [3, 6], pw: 7, h: 2 },
  avocado: { n: [2, 4], pw: 12, h: 3 },
  truffle: { n: [3, 5], pw: 8, h: 2 },
};
export const isScatter = (k) => !!SCATTER[k];
const layoutCache = new Map();
export function scatterLayout(L, w) {
  const key = `${L.k}|${L.seed || 1}|${w}`;
  let lay = layoutCache.get(key);
  if (lay) return lay;
  const S = SCATTER[L.k], hw = w / 2, sc = w / 44;
  const r = new Rng(((L.seed || 1) * 2654435761) >>> 0 ^ L.k.length * 977);
  const n = S.n[0] + Math.floor(r.next() * (S.n[1] - S.n[0] + 1));
  const slot = (w + 2) / n;
  const pieces = [];
  for (let i = 0; i < n; i++) {
    const pw = Math.max(4, Math.round(S.pw * sc * (0.78 + 0.45 * r.next())));
    let pcx = -hw - 1 + slot * (i + 0.5) + (r.next() - 0.5) * slot * 0.6;
    pcx = clamp(pcx, -hw - 2 + pw / 2, hw + 2 - pw / 2);
    const ph = S.h - (S.h > 2 && r.next() < 0.25 ? 1 : 0);
    pieces.push({ pcx: Math.round(pcx), pw, ph, z: r.next() });
  }
  // 그리는 순서를 섞고, 앞서 놓인 조각과 많이 겹치면 그 위에 얹힌다
  pieces.sort((a, b) => a.z - b.z);
  pieces.forEach((p, i) => {
    p.i = i; p.raise = 0;
    for (let j = 0; j < i; j++) {
      const q = pieces[j];
      const ov = Math.min(p.pcx + p.pw / 2, q.pcx + q.pw / 2) - Math.max(p.pcx - p.pw / 2, q.pcx - q.pw / 2);
      if (ov > Math.min(p.pw, q.pw) * 0.3) p.raise = Math.max(p.raise, q.raise + 1);
    }
    p.raise = Math.min(1, p.raise);
  });
  lay = { pieces, h: S.h + (pieces.some((p) => p.raise) ? 1 : 0) };
  if (layoutCache.size > 2000) layoutCache.clear();
  layoutCache.set(key, lay);
  return lay;
}
// 조각 하나 그리기 (가운데 pcx, 바닥 yb, 너비 pw, 두께 ph)
const PIECE = {
  tomato(f, pcx, yb, pw, ph, s) {
    const top = yb - ph;
    slab(f, pcx, yb, pw, ph, P.tomato, { round: 1, seed: s, base: 2.6, ly: 2.2,
      fn: (x, y) => (y === top + 1 && hash2(x, 7, s) < 0.22 ? hex('#ffd36a') : undefined) });
  },
  onion(f, pcx, yb, pw, ph, s) {
    const x0 = Math.round(pcx - pw / 2), top = yb - ph;
    for (let x = x0; x < x0 + pw; x++) {
      const e = x === x0 || x === x0 + pw - 1;
      f.px(x, top, e ? P.onion[1] : P.onion[3]);
      f.px(x, top + 1, e ? P.onion[0] : (x - x0 + s) % 3 === 1 ? P.onion[4] : P.onion[2]);
    }
  },
  pickle(f, pcx, yb, pw, ph, s) {
    const top = yb - ph;
    slab(f, pcx, yb, pw, ph, P.pickle, { seed: s, base: 2.8, ly: 1.6,
      fn: (x, y, u) => (y === top && Math.abs(u - 0.5) < 0.2 ? P.pickle[4] : undefined) });
  },
  mushroom(f, pcx, yb, pw, ph, s) {
    const top = yb - ph;
    slab(f, pcx, yb, pw, ph, P.mushroom, { round: 2, roundBot: false, seed: s, base: 2.4, ly: 2.4,
      fn: (x, y, u) => (y === top + ph - 1 && Math.abs(u - 0.5) < 0.18 ? P.mushroom[4] : undefined) });
  },
  jalapeno(f, pcx, yb, pw, ph, s) {
    const x0 = Math.round(pcx - pw / 2), top = yb - ph;
    for (let x = x0; x < x0 + pw; x++) {
      const e = x === x0 || x === x0 + pw - 1;
      f.px(x, top, e ? P.jalapeno[1] : P.jalapeno[3]);
      f.px(x, top + 1, e ? P.jalapeno[0] : (x - x0 + s) % 2 ? hex('#e8efb0') : P.jalapeno[2]);
    }
  },
  avocado(f, pcx, yb, pw, ph, s) {
    slab(f, pcx, yb, pw, ph, P.avocado, { round: 1, seed: s, base: 3, ly: 1.8, edge: hex('#20300a'),
      fn: (x, y) => (y === yb - 1 ? hex('#1f300c') : undefined) });
  },
  truffle(f, pcx, yb, pw, ph, s) {
    slab(f, pcx, yb, pw, ph, P.truffle, { seed: s, base: 2.2, round: 1,
      fn: (x, y) => (hash2(x, y, s) < 0.3 ? hex('#a68f76') : undefined) });
    if (s % 3 === 0) f.light(pcx - 1, yb - ph, hex('#ffe8c0'), 0.25);
  },
};
function drawScatter(f, L, cx, yb, w) {
  const lay = scatterLayout(L, w);
  const s = L.seed || 1;
  for (const p of lay.pieces) {
    if (L.only != null && p.i !== L.only) continue;
    const x = Math.round(cx + p.pcx);
    // 아래 재료 윗면이 낮은 곳(앞서 놓인 조각 사이 틈)으로 살짝 내려앉는다
    let sink = 0;
    if (L.under && !p.raise) {
      let m = Infinity;
      for (let dx = -Math.floor(p.pw / 2); dx < Math.ceil(p.pw / 2); dx++) { const u = L.under[p.pcx + dx]; if (u != null) m = Math.min(m, u); }
      if (m !== Infinity) sink = clamp(m, 0, 2);
    }
    PIECE[L.k](f, x, yb + sink - p.raise, p.pw, p.ph, s + p.i * 7);
  }
}


// 아래 재료 정보가 없을 때(아이콘 등) 쓰는 둥근 패티 모양: 가운데는 평평, 모서리는 둥글게
const DEFAULT_UNDER = (edge) => { const u = {}; for (let x = -edge; x < edge; x++) { const ax = x < 0 ? -x - 1 : x; u[x] = ax >= edge - 1 ? 1 : 0; } return u; };
// 레이어의 윗면 모양: 가로 위치(가운데 기준) → 맨 위 픽셀이 레이어 윗줄보다 몇 칸 아래인지
const profCache = new Map();
export function topProfile(L, w = 44) {
  if (!L) return null;
  const key = `${L.k}|${L.r || ''}|${L.seed}|${(L.a ?? 0).toFixed(2)}|${(L.b ?? 0).toFixed(2)}|${(L.t ?? 0).toFixed(2)}|${w}`;
  let pr = profCache.get(key);
  if (pr) return pr;
  const W = w + 24, cx = Math.floor(W / 2), yb = 30;
  const F = new Frame(W, 44);
  const h = drawLayer(F, { ...L, melt: 1, bend: 1, under: null }, cx, yb, w, 0);
  const top = yb - h;
  pr = {};
  for (let x = 0; x < W; x++) for (let y = Math.max(0, top - 3); y < F.h; y++) if (F.c[(y * W + x) * 4 + 3]) { pr[x - cx] = y - top; break; }
  if (profCache.size > 800) profCache.clear();
  profCache.set(key, pr);
  return pr;
}

// ── 레이어 하나 그리기 (옆에서 본 모습). 반환: 높이 ──
export function drawLayer(f, L, cx, yb, w, time = 0) {
  const h = layerH(L), s = L.seed || 1, hw = w / 2, top = yb - h;
  const kind = INGS[L.k].kind;
  if (kind === 'bun') {
    const crust = crustOf(L.k), crumb = crumbRamp(L.t ?? 0.05);
    if (L.r === 'bot') {
      slab(f, cx, yb, w, h, crust, { round: 2, roundTop: false, noise: 0.6, seed: s, ly: 2.2 });
      slab(f, cx, top + 2, w, 2, crumb, { outline: false, noise: 0.9, seed: s + 1, edge: crust[1], ly: 0.6, base: 2 });
      toastMarks(f, cx, top, w, L, s);
      if (L.k === 'pretzel') salt(f, cx, top + 2, w, 4, s);
    } else if (L.r === 'mid') {
      slab(f, cx, yb, w, h, crust, { round: 1, noise: 0.6, seed: s, ly: 1 });
      slab(f, cx, top + 1, w - 2, 1, crumb, { outline: false, seed: s + 1, edge: crust[1], base: 2.5 });
      slab(f, cx, yb, w - 2, 1, crumb, { outline: false, seed: s + 2, edge: crust[1], base: 1.4 });
    } else drawTopBun(f, L, cx, yb, w, s);
    return h;
  }
  if (kind === 'patty') { drawPattySide(f, L, cx, yb, w, s, time); return h; }
  if (kind === 'sauce') { drawSauce(f, SAUCE[L.k], cx, yb, w, s); return h; }
  if (SCATTER[L.k]) { drawScatter(f, L, cx, yb, w); return layerH(L); }
  switch (L.k) {
    case 'cheddar': {
      // 치즈 한 장이 아래 재료의 윗면 모양을 따라 휘어진다.
      // bend: 0 평평 → 1 다 휘어짐 (착지 직후 살짝 넘쳤다가 자리 잡음), melt: 녹아서 스며들고 방울이 흐름
      const C = P.cheddar;
      const m = clamp(L.melt ?? 1);
      const bend = L.bend ?? 1;
      const half = Math.round(hw) + 2;
      const under = L.under || DEFAULT_UNDER(Math.round(hw) - 1);
      let lo = Infinity, hi = -Infinity;
      for (let x = -half; x < half; x++) if (under[x] != null) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
      // 조각 재료(양파, 피클 등) 사이의 빈틈은 양옆 조각 중 높은 쪽을 이어서 치즈가 다리처럼 건너간다
      const surf = {};
      for (let x = lo; x <= hi; x++) {
        if (under[x] != null) { surf[x] = under[x]; continue; }
        let l = x - 1, r = x + 1;
        while (l >= lo && under[l] == null) l--;
        while (r <= hi && under[r] == null) r++;
        surf[x] = Math.min(under[l] ?? 0, under[r] ?? 0);
      }
      const ys = {}, lowest = {};
      const bendIn = Math.max(0, bend);
      for (let x = -half; x < half; x++) {
        let off;
        if (x >= lo && x <= hi) {
          // 윗면 굴곡 따라가기: 5칸 평균이라 1픽셀 요철은 무시하고 둥근 모서리만 따라간다
          let sum = 0, n = 0;
          for (let k = -2; k <= 2; k++) { const v = surf[x + k]; if (v != null) { sum += v; n++; } }
          off = Math.floor(clamp(sum / n, -2, 3) * bendIn + 0.35);
        } else {
          // 패티 밖으로 나온 부분: 모서리를 감싸며 최대 3칸까지만 처진다
          const o = Math.max(1, x < lo ? lo - x : x - hi);
          const edgeOff = clamp(surf[x < lo ? lo : hi] ?? 1, 0, 2);
          if (bend < 0) off = o >= 3 ? -1 : 0;                                   // 떨어지는 중: 끝만 살짝 들림
          else off = Math.min(3, Math.round(edgeOff * bend + o * 0.85 * bend + m * 0.6 * (o > 1 ? 1 : 0)));
        }
        ys[x] = top + off;
      }
      for (let x = -half; x < half; x++) {
        const X = cx + x, y0 = ys[x];
        const inside = x >= lo && x <= hi;
        // 옆 칸과 끊기지 않게 세로로 이어 채우기 (꺾이는 부분이 두툼한 덩어리가 되도록)
        const nb = x < 0 ? ys[x + 1] : ys[x - 1];
        const from = nb != null ? Math.min(y0, nb + 1) : y0;
        for (let y = from; y <= y0 + 1; y++) {
          let c;
          if (y === y0 + 1) c = inside ? C[2] : C[1];                                     // 아랫면
          else if (y === y0 && y === from) c = hash2(x >> 2, 0, s) < 0.12 ? C[4] : C[3];   // 윗면 (광택은 띄엄띄엄)
          else c = x < 0 ? C[3] : C[2];                                                    // 꺾인 옆면, 왼쪽에서 빛
          f.px(X, y, c);
        }
        let bottom = y0 + 1;
        if (inside && bend > 0.4) {
          // 아래 재료 윗면에 닿을 때까지 채워서 틈 없이 착 붙는다
          const touch = yb + clamp(under[x] ?? surf[x], -2, 3) - 1;
          for (let y = y0 + 2; y <= touch; y++) f.px(X, y, C[1]);
          bottom = Math.max(bottom, touch);
          // 녹아서 조금 더 스며듦
          if (hash2(x, 7, s) < m * 0.6) { f.px(X, bottom + 1, hash2(x, 8, s) < 0.5 ? C[2] : C[1]); bottom += 1; }
        }
        lowest[x] = bottom;
      }
      // 방울: 양쪽 가장자리는 길게, 가운데는 짧게. 시작 시점이 조금씩 다르다
      const drips = [
        { x: -half + 1, max: 3 + Math.floor(hash2(1, 4, s) * 3), d: 0.3 + hash2(1, 5, s) * 0.15 },
        { x: half - 2, max: 2 + Math.floor(hash2(2, 4, s) * 3), d: 0.4 + hash2(2, 5, s) * 0.2 },
        { x: Math.round((hash2(3, 6, s) - 0.5) * hw), max: 2, d: 0.6 + hash2(3, 5, s) * 0.2 },
      ];
      for (const dp of drips) {
        const g = clamp((m - dp.d) / (1 - dp.d));
        if (g <= 0) continue;
        const len = Math.round(dp.max * (1 - Math.pow(1 - g, 3)));
        const y0 = (lowest[dp.x] ?? yb) + 1, X = cx + dp.x;
        for (let k = 0; k < len; k++) {
          const last = k === len - 1;
          if (k === 0 && len > 1) { f.px(X, y0, C[2]); f.px(X + 1, y0, C[1]); }
          else if (last) { f.px(X, y0 + k, C[3]); f.px(X + 1, y0 + k, C[1]); f.px(X, y0 + k + 1, C[1]); }
          else f.px(X, y0 + k, C[2]);
        }
      }
      break;
    }
    case 'blue': {
      slab(f, cx, yb, w, 3, P.blue, { seed: s, bump: 0.45, noise: 1.2, base: 2.6,
        fn: (x, y) => (hash2(x, y, s + 5) < 0.16 ? (hash2(x, y, s + 6) < 0.5 ? hex('#2d4f8a') : hex('#4f7ab8')) : undefined) });
      break;
    }
    case 'lettuce': {
      for (let x = Math.round(cx - hw - 3); x < Math.round(cx + hw + 3); x++) {
        const wv = Math.sin(x * 0.85 + s) + Math.sin(x * 0.37 + s * 2);
        const t0 = Math.round(wv * 0.6), b0 = Math.round(Math.sin(x * 0.7 + s * 3) * 1.1 + 0.4);
        const edgeX = Math.abs(x - cx) > hw + 1;
        for (let y = top + t0 + (edgeX ? 1 : 0); y < yb + Math.max(0, b0); y++) {
          const v = (y - top) / (h + 1);
          let st = 3 - v * 2.4 + (x < cx ? 0.4 : -0.3) + (hash2(x, y, s) - 0.5) * 0.8;
          if (y === top + t0) st += 1;
          if (y === yb + Math.max(0, b0) - 1) st = 0;
          f.px(x, y, pickStep(P.lettuce, st));
        }
        if ((x + s) % 6 === 0) f.px(x, top + t0 + 1, P.lettuce[4]); // 잎맥
      }
      break;
    }
    case 'bacon': {
      for (let x = Math.round(cx - hw - 2); x < Math.round(cx + hw + 2); x++) {
        const o = Math.round(Math.sin(x * 0.55 + s) * 0.9);
        const rows = [P.bacon[4], P.bacon[2], P.bacon[1]];
        rows.forEach((c, y) => {
          let cc = c;
          if (y === 0 && hash2(x, 0, s) < 0.25) cc = P.bacon[3];
          if (y === 1 && hash2(x, 1, s) < 0.18) cc = P.bacon[3];
          f.px(x, top + y + o, cc);
        });
        if (o > 0) f.px(x, top + 3 + o - 1, P.bacon[0]);
      }
      break;
    }
    case 'egg': {
      // 흰자 (불규칙한 가장자리)
      slab(f, cx, yb, w + 2, 2, P.eggW, { seed: s, bump: 0.35, base: 3, ly: 1, edge: P.eggW[1] });
      const yr = 6;
      for (let y = 0; y < 3; y++) {
        const rw = Math.round(yr * Math.sqrt(1 - Math.pow((2 - y) / 3, 2)) + (y === 2 ? 1 : 0));
        for (let x = -rw; x < rw; x++) {
          const nx = x / rw;
          let st = 2.6 - nx * 1.2 + (2 - y) * 0.2;
          if (y === 0 && x > -rw && x < -rw + 3) st = 4.2;
          f.px(cx - 1 + x, top + y, pickStep(P.yolk, st));
        }
      }
      f.px(cx - 4, top + 1, P.yolk[4]);
      break;
    }
    case 'pineapple': {
      slab(f, cx, yb, w - 2, 3, P.pineapple, { round: 1, seed: s, base: 2.6, noise: 0.5,
        fn: (x, y, u) => (Math.abs(u - 0.5) < 0.12 ? (y === top ? P.pineapple[1] : P.pineapple[0]) : (y === top && (x + s) % 4 === 0 ? hex('#8a5a12') : undefined)) });
      break;
    }
    case 'onionring': {
      slab(f, cx, yb, w + 2, 4, P.ring, { round: 2, seed: s, bump: 0.3, noise: 1.3, base: 2.6, ly: 2,
        fn: (x, y, u) => (Math.abs(u - 0.5) < 0.15 && y > top && y < yb - 1 ? (y === top + 1 ? P.ring[1] : hex('#f3ead0')) : undefined) });
      break;
    }
    case 'kimchi': {
      slab(f, cx, yb, w, 3, P.kimchi, { seed: s, bump: 0.5, noise: 1.6, base: 2.4,
        fn: (x, y) => (hash2(x, y, s + 3) < 0.12 ? hex('#f6e2b4') : hash2(x, y, s + 4) < 0.06 ? hex('#5a8a2a') : undefined) });
      break;
    }
    case 'gold': {
      for (let x = Math.round(cx - hw - 1); x < Math.round(cx + hw + 1); x++) {
        const o = Math.round(Math.sin(x * 1.3 + s) * 0.6);
        const st = 2.4 + Math.sin(x * 0.9 + time * 3) * 1.2 + (hash2(x, 0, s) - 0.5);
        f.px(x, top + o, pickStep(P.gold, st));
      }
      const tw = Math.floor(time * 2.2 + s) % 5;
      const sx = Math.round(cx - hw + 3 + ((tw * 7 + s) % Math.max(1, w - 6)));
      const k = Math.sin((time * 2.2 + s) % 1 * Math.PI);
      f.px(sx, top, 0xffffff);
      f.light(sx, top, hex('#fff2a0'), 0.9 * k);
      f.glow(sx, top, 5, hex('#ffd84a'), 0.3 * k);
      break;
    }
  }
  return h;
}

function drawTopBun(f, L, cx, yb, w, s) {
  const h = HEIGHT.top, top = yb - h, hw = w / 2;
  const crust = crustOf(L.k), crumb = crumbRamp(L.t ?? 0.05);
  const n = crust.length;
  for (let y = 0; y < h; y++) {
    const k = (h - 1 - y) / (h - 1);
    const rw = hw * Math.pow(1 - Math.pow(k * 0.97, 2.6), 1 / 2.6);
    const x0 = Math.round(cx - rw), x1 = Math.round(cx + rw) - 1;
    for (let x = x0; x <= x1; x++) {
      const nx = (x + 0.5 - cx) / rw;
      let c;
      if (y >= h - 2) {
        // 잘린 면 (토스트 정도)
        c = x === x0 || x === x1 ? crust[1] : pickStep(crumb, (y === h - 2 ? 2.4 : 1.2) + (hash2(x, y, s) - 0.5) * 0.9);
        if (y === h - 1 && (x === x0 || x === x1)) c = crust[0];
      } else {
        let st = (n - 1) * 0.5 - nx * 1.6 + k * 2.4 + (hash2(x, y, s) - 0.5) * 0.5;
        // 하이라이트
        const hx = nx + 0.45, hy = k - 0.62;
        if (hx * hx * 3 + hy * hy * 9 < 0.35) st += 1.4;
        c = pickStep(crust, st);
        if (x === x0 || x === x1 || y === 0) c = crust[0];
        if (y === h - 3) c = crust[Math.max(0, Math.round(st) - 2)];
      }
      f.px(x, top + y, c);
    }
  }
  // 브리오슈 광택
  if (L.k === 'brioche') { f.px(cx - Math.round(hw * 0.45), top + 2, hex('#fff6d8')); f.px(cx - Math.round(hw * 0.45) + 1, top + 2, hex('#fff6d8')); }
  // 참깨 / 소금
  if (L.k === 'sesame' || L.k === 'brioche') {
    for (let i = 0; i < 9; i++) {
      const yy = 2 + Math.floor(hash2(i, 1, s) * (h - 6));
      const k = (h - 1 - yy) / (h - 1);
      const rw = hw * Math.pow(1 - Math.pow(k * 0.97, 2.6), 1 / 2.6) - 2;
      const xx = Math.round(cx - rw + hash2(i, 2, s) * rw * 2);
      f.px(xx, top + yy, P.sesame[2]);
      f.px(xx + 1, top + yy, P.sesame[1]);
      f.px(xx + 1, top + yy + 1, P.sesame[0]);
    }
  }
  if (L.k === 'squid') {
    for (let i = 0; i < 7; i++) {
      const yy = 2 + Math.floor(hash2(i, 1, s) * (h - 6)), xx = Math.round(cx - hw * 0.6 + hash2(i, 2, s) * hw * 1.2);
      f.px(xx, top + yy, hex('#e8e4da'));
    }
  }
  if (L.k === 'pretzel') {
    salt(f, cx, top + 1, w - 6, h - 4, s);
    // 칼집
    for (let x = -4; x <= 4; x++) f.px(cx + x, top + 3 + Math.round(Math.abs(x) * 0.3), hex('#e2a35a'));
  }
}

function salt(f, cx, top, w, h, s) {
  for (let i = 0; i < 6; i++) {
    const xx = Math.round(cx - w / 2 + hash2(i, 5, s) * w), yy = top + Math.floor(hash2(i, 6, s) * h);
    f.px(xx, yy, 0xffffff);
  }
}

function toastMarks(f, cx, top, w, L, s) {
  if ((L.t ?? 0) < 0.25) return;
  const c = crumbRamp(Math.min(1.1, (L.t ?? 0) + 0.3))[0];
  for (let x = Math.round(cx - w / 2 + 3); x < cx + w / 2 - 3; x += 5) f.px(x, top, c);
}

function drawPattySide(f, L, cx, yb, w, s, time) {
  const h = HEIGHT[L.k], top = yb - h;
  const v = (L.a + L.b) / 2;
  const ramp = pattyRamp(L.k, v), rTop = pattyRamp(L.k, L.b), rBot = pattyRamp(L.k, L.a);
  const ww = w + (L.k === 'wagyu' ? 0 : 0) - 2;
  const bump = L.k === 'chicken' ? 0.55 : 0.35;
  slab(f, cx, yb, ww, h, ramp, {
    round: 2, seed: s, bump, noise: L.k === 'chicken' ? 1.8 : 1.3, base: 2.2, ly: 1.6,
    fn: (x, y, u, vv, c, st) => {
      if (y === top || y === top + 1 && hash2(x, 9, s) < 0.4) return pickStep(rTop, st + 0.3);
      if (y === yb - 2) return pickStep(rBot, st - 0.2);
      if (L.k === 'wagyu' && hash2(x >> 1, y, s + 4) < 0.18) return mix(c, v < 0.2 ? 0xf6d8dc : 0xf2d39a, 0.65);
      if (L.k === 'beef' && v < 0.2 && hash2(x, y, s + 4) < 0.08) return 0xf4c9cf;
      if (L.k === 'chicken' && hash2(x, y, s + 4) < 0.1) return pickStep(ramp, 4);
      return undefined;
    },
  });
  if (v > 0.82 && v < 1.2) {
    // 탄 패티: 잔불 반짝임
    const k = 0.5 + 0.5 * Math.sin(time * 5 + s);
    f.light(cx - 3, top + 2, hex('#ff6a1c'), 0.15 * k * (time > 0 ? 1 : 0));
  }
  const g = emberGlow(v);
  if (g > 0) {
    // 숯: 옆면의 주황 균열
    for (let x = Math.round(cx - ww / 2) + 2; x < cx + ww / 2 - 2; x++) {
      if (hash2(x, 3, s + 11) > 0.16) continue;
      const y = top + 1 + Math.floor(hash2(x, 4, s) * (h - 2));
      f.px(x, y, pickStep(CRACK, g * 3)); f.light(x, y, 0xff6a1c, 0.3 * g);
    }
  }
}

function drawSauce(f, ramp, cx, yb, w, s) {
  const top = yb - 1, hw = w / 2;
  for (let x = Math.round(cx - hw + 1); x < Math.round(cx + hw); x++) {
    const o = Math.round(Math.sin(x * 0.7 + s) * 0.5);
    f.px(x, top + o, o < 0 ? ramp[3] : ramp[2]);
    if (o >= 0 && hash2(x, 3, s) < 0.2) f.px(x, top + o + 1, ramp[1]);
  }
  for (let i = 0; i < 2; i++) {
    const dx = Math.round(-hw + 3 + hash2(i, 1, s) * (w - 6));
    f.px(cx + dx, yb, ramp[2]); f.px(cx + dx, yb + 1, ramp[1]);
  }
}

// ── 버거 전체 (아래부터) ── layers: 맨 아래 빵부터. 반환: 총 높이
// 흩뿌림 재료가 흩뿌림 재료 위에 오면 눌려서 1px 파고든다 (실제 버거처럼 빈틈 없이)
export const layerAdvance = (L, prev) => (SCATTER[L.k] && prev && SCATTER[prev.k] ? layerH(L) - 1 : layerH(L));
export function stackHeight(layers) { return layers.reduce((s, L, i) => s + layerAdvance(L, layers[i - 1]), 0); }
export function drawBurger(f, layers, cx, yb, w, time = 0, drops = null) {
  let y = yb;
  layers.forEach((L, i) => {
    const off = drops ? drops(i, L) : 0;
    const Ld = (L.k === 'cheddar' || SCATTER[L.k]) && i > 0 && !L.under ? { ...L, under: topProfile(layers[i - 1], w) } : L;
    drawLayer(f, Ld, cx, Math.round(y + off), w, time);
    y -= layerAdvance(L, layers[i - 1]);
  });
  return yb - y;
}

// ── 그릴 위 (비스듬히 내려다본 모습) ──
// 패티: 위를 보는 면(b) 색, 옆 두께, 그릴 자국
export function drawPattyTop(f, it, cx, cy, sq = 1, flipPhase = -1, time = 0) {
  const worst = Math.max(it.a, it.b);
  const shrink = ashShrink(worst);
  const rx = 15 * (1 - 0.22 * shrink), ry = 7 * sq * (1 - 0.2 * shrink);
  const thick = Math.max(1, Math.round(3 * Math.max(0.35, sq) * (1 - 0.5 * shrink)));
  let upSide = it.b, downSide = it.a;
  if (flipPhase >= 0.5) { upSide = it.a; downSide = it.b; }
  const rUp = pattyRamp(it.k, upSide), rSide = pattyRamp(it.k, (it.a + it.b) / 2), rDown = pattyRamp(it.k, downSide);
  const s = it.seed;
  // 옆면
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x + 0.5 - cx) / rx;
    if (Math.abs(nx) > 1) continue;
    const yy = cy + ry * Math.sqrt(1 - nx * nx);
    for (let t = 0; t < thick; t++) {
      const st = 2.2 - nx * 1.2 - t * 0.8 + (hash2(x, t, s) - 0.5) * 0.8;
      f.px(x, Math.floor(yy) + t, t === thick - 1 ? pickStep(rDown, st - 0.8) : pickStep(rSide, st));
    }
  }
  // 윗면
  const ry2 = Math.max(0.6, ry);
  f.ellipse(cx, cy, rx, ry2, (nx, ny, x, y) => {
    const r = Math.hypot(nx, ny);
    if (r > 0.93 && hash2(x, y, s + 2) < (it.k === 'chicken' ? 0.5 : 0.3)) return null;
    let st = 2.3 - nx * 0.9 - ny * 1.1 + (hash2(x, y, s) - 0.5) * (it.k === 'chicken' ? 1.8 : 1.3);
    if (r > 0.85) st -= 1;
    let c = pickStep(rUp, st);
    // 그릴 자국 (대각선)
    if (upSide > 0.25 && sq > 0.5) {
      const m = ((x - Math.round((y - cy) * 2) + s) % 7 + 7) % 7;
      if (m === 0) c = mix(c, rUp[0], clamp((upSide - 0.2) * 2.2) * 0.9);
    }
    if (it.k === 'wagyu' && hash2(x >> 1, y, s + 4) < 0.16) c = mix(c, upSide < 0.2 ? 0xf6d8dc : 0xf2d39a, 0.6);
    if (it.k === 'beef' && upSide < 0.2 && hash2(x, y, s + 4) < 0.07) c = 0xf4c9cf;
    if (upSide > 0.85 && upSide < 1.6 && hash2(x, y, s + 7) < 0.06) c = 0x050404;
    // 숯: 깜빡이는 주황 균열
    const g = emberGlow(upSide);
    if (g > 0 && (hash2(x >> 1, y, s + 11) < 0.13 || hash2(x, y >> 1, s + 12) < 0.05)) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 4 + hash2(x, y, s) * 6);
      c = pickStep(CRACK, g * pulse * 3.4);
      f.light(x, y, 0xff6a1c, 0.35 * g * pulse);
    }
    // 재: 바스러진 가장자리와 얼룩
    if (upSide > 1.65) {
      if (r > 0.8 && hash2(x, y, s + 13) < 0.45 * ashShrink(upSide) + 0.15) return null;
      if (hash2(x, y, s + 14) < 0.12) c = pickStep(ASH, 4);
    }
    return c;
  });
  // 윗면 테두리 반사광 (좌상단)
  for (let a = Math.PI * 1.05; a < Math.PI * 1.55; a += 0.08) {
    f.dot(cx + Math.cos(a) * (rx - 1), cy + Math.sin(a) * (ry2 - 1), pickStep(rUp, 4), 0.7);
  }
}

// 빵 한 쌍 (자른 면이 아래로)
export function drawBunTop(f, it, cx, cy) {
  const burn = clamp((it.t - 0.55) * 1.6) * 0.75;
  const crust = crustOf(it.k).map((c, i) => mix(c, P.crumbBurnt[Math.min(3, Math.max(0, i - 2))], burn)), crumb = crumbRamp(it.t);
  const s = it.seed;
  // 아래쪽 빵 (뒤집혀서 바닥 껍질이 보임)
  const bx = cx + 9, by = cy + 1;
  for (let x = bx - 8; x <= bx + 8; x++) {
    const nx = (x + 0.5 - bx) / 8.5;
    if (Math.abs(nx) > 1) continue;
    const yy = by + 4.5 * Math.sqrt(1 - nx * nx);
    f.px(x, Math.floor(yy), pickStep(crumb, 1.5));
    f.px(x, Math.floor(yy) + 1, crumb[0]);
  }
  f.ellipse(bx, by, 8.5, 4.5, (nx, ny, x, y) => {
    let st = 3 - nx * 1.2 - ny * 1.3 + (hash2(x, y, s) - 0.5) * 0.6;
    if (Math.hypot(nx, ny) > 0.88) st -= 1.4;
    return pickStep(crust, st);
  });
  // 위쪽 빵 (돔)
  const tx = cx - 8, ty = cy - 1;
  for (let x = tx - 9; x <= tx + 9; x++) {
    const nx = (x + 0.5 - tx) / 9.5;
    if (Math.abs(nx) > 1) continue;
    const yy = ty + 3 + 5 * Math.sqrt(1 - nx * nx);
    f.px(x, Math.floor(yy) - 1, pickStep(crust, 1.6 - nx));
    f.px(x, Math.floor(yy), pickStep(crumb, 1.4));
    f.px(x, Math.floor(yy) + 1, crumb[0]);
  }
  f.ellipse(tx, ty, 9.5, 7.5, (nx, ny, x, y) => {
    let st = 3.2 - nx * 1.5 - ny * 1.6 + (hash2(x, y, s) - 0.5) * 0.5;
    const hx = nx + 0.35, hy = ny + 0.4;
    if (hx * hx + hy * hy < 0.08) st += 1.5;
    if (Math.hypot(nx, ny) > 0.9) st -= 1.5;
    return pickStep(crust, st);
  });
  if (it.k !== 'pretzel' && it.k !== 'squid') {
    for (let i = 0; i < 7; i++) {
      const a = hash2(i, 1, s) * TAU, r = Math.sqrt(hash2(i, 2, s)) * 0.7;
      const x = Math.round(tx + Math.cos(a) * r * 9), y = Math.round(ty + Math.sin(a) * r * 6.5);
      f.px(x, y, P.sesame[2]); f.px(x + 1, y, P.sesame[0]);
    }
  } else if (it.k === 'pretzel') salt(f, tx, ty - 4, 12, 8, s);
}

// ── 아이콘 ──
const BOTTLE_CAP = { ketchup: '#e8e2d6', mustard: '#e8e2d6', mayo: '#4d9dff', bbq: '#2a1a12', sriracha: '#2f8a3a' };
function drawBottle(f, k, cx, yb) {
  const r = SAUCE[k], w = 12, h = 17, top = yb - h;
  for (let y = 0; y < h; y++) {
    const sh = y < 3 ? [3, 2, 1][y] : 0; // 어깨
    const x0 = cx - w / 2 + sh, x1 = cx + w / 2 - sh - 1;
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / Math.max(1, x1 - x0);
      let st = 2.4 - (u - 0.3) * 2.2 - (y / h) * 0.6;
      let c = pickStep(r, st);
      if (x === x0 + 2 && y > 2 && y < h - 3) c = 0xffffff; // 하이라이트
      if (x === x0 || x === x1 || y === h - 1) c = r[0];
      if (y >= 7 && y <= 11 && x > x0 && x < x1) c = y === 7 || y === 11 ? hex('#d9cbb0') : hex('#f6ecd8'); // 라벨
      f.px(x, top + y, c);
    }
  }
  const cc = hex(BOTTLE_CAP[k]);
  for (let y = -5; y < 0; y++) for (let x = -2; x < 2; x++) f.px(cx + x, top + y, x === -2 ? shade(cc, 1.15) : x === 1 ? shade(cc, 0.65) : cc);
  f.px(cx - 1, top - 7, shade(cc, 0.8)); f.px(cx - 1, top - 6, cc); f.px(cx, top - 6, shade(cc, 0.7));
  for (let x = -3; x <= 2; x++) f.px(cx + x, top + 9, pickStep(r, 2)); // 라벨 위 소스 방울 표시
}

// 거꾸로 든 소스 병 (노즐 끝이 tipX, tipY). squeeze 0..1: 병 몸통 가운데를 꾹 쥔 정도
export function drawBottleDown(f, k, tipX, tipY, squeeze = 0) {
  const cx = tipX + 1; // 노즐은 병 가운데보다 1px 왼쪽
  const g = {
    px(x, y, c) {
      // 원래 그림(바로 선 병, yb=0)을 위아래로 뒤집고, 몸통 가운데를 좁힌다
      const prof = y <= -1 && y >= -17 ? Math.max(0, 1 - Math.abs(y + 9) / 8) : 0;
      const nx = Math.round(cx - 0.5 + (x - cx + 0.5) * (1 - 0.32 * squeeze * prof));
      f.px(nx, tipY - 24 - y, c);
    },
  };
  drawBottle(g, k, cx, 0);
}
export function ingredientIcon(k) {
  const w = 34, h = 26;
  const f = new Frame(w, h);
  const kind = INGS[k].kind;
  const cx = 17;
  if (kind === 'bun') {
    drawLayer(f, { k, r: 'bot', t: 0.05, seed: 3 }, cx, h - 2, 30);
    drawLayer(f, { k, r: 'top', t: 0.05, seed: 5 }, cx, h - 10, 30);
  } else if (kind === 'patty') {
    drawPattyTop(f, { k, a: 0.02, b: 0.02, seed: 6 }, cx, 12, 1);
  } else if (kind === 'sauce') {
    drawBottle(f, k, cx, h - 2);
  } else {
    // 같은 재료를 세 장 겹쳐서 쌓은 모습
    const lh = HEIGHT[k] || 2;
    const gap = Math.max(2, lh + 1);
    let y = h - 3;
    for (let i = 0; i < 3; i++) {
      drawLayer(f, { k, seed: 4 + i * 13 }, cx + (i === 1 ? 1 : 0), y, 24);
      y -= gap;
    }
  }
  return frameToCanvas(f);
}

export function burgerCanvas(layers, w = 48, h = 56, silhouette = false, bw = 34) {
  const total = stackHeight(layers) + 6;
  const fh = Math.max(h, total + 4);
  const f = new Frame(w, fh);
  drawBurger(f, layers, Math.floor(w / 2), fh - 3, bw);
  if (silhouette) {
    for (let i = 0; i < w * fh; i++) {
      if (f.c[i * 4 + 3] > 0) { f.c[i * 4] = 78; f.c[i * 4 + 1] = 60; f.c[i * 4 + 2] = 50; f.c[i * 4 + 3] = 255; }
    }
    f.l.fill(0);
  }
  return frameToCanvas(f);
}

export { P as PALETTE, SAUCE };
