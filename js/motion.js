// 조립대에 재료를 내려놓는 움직임. 재료마다 무게감이 다르다.
import { clamp, ease, Frame, hash2 } from './engine.js';

// h0: 떨어지기 시작하는 높이(px)  T: 낙하 시간  flutter: 나풀거림(0/1)
// sway/swayF: 좌우 흔들림  squash: 착지 때 눌림 정도  freq/damp: 출렁임 주파수와 감쇠
// kick: 아래 쌓인 버거가 받는 충격(px)  land: 착지 효과 종류
const HEAVY = { h0: 58, T: 0.27, squash: 0.34, freq: 24, damp: 10, kick: 2.4, land: 'grease' };
const BUN = { h0: 50, T: 0.29, squash: 0.24, freq: 19, damp: 9, kick: 1.7, land: 'crumbs' };
const MEDIUM = { h0: 44, T: 0.3, squash: 0.17, freq: 21, damp: 10, kick: 1, land: 'bits', sway: 1.2, swayF: 10 };
const LEAF = { h0: 42, T: 0.58, flutter: 1, sway: 4, swayF: 8, squash: 0.08, freq: 16, damp: 11, kick: 0.4, land: 'leaf' };
// 치즈: 얇은 한 장이라 공기 저항을 조금 받으며 곧게 내려앉고, 착지 후 천천히 녹아 처진다
const CHEESE = { h0: 48, T: 0.26, sheet: true, squash: 0.06, freq: 20, damp: 14, kick: 0.7, land: 'cheese', melt: 1.6, meltDelay: 0.3 };
// 치즈가 휘어지는 정도: 떨어지는 동안 가장자리가 살짝 들렸다가, 닿으면 확 꺾여 넘쳤다가 자리 잡음
export function cheeseBend(pose) {
  if (!pose.landed) return pose.fall > 0.35 ? -1 : 0;
  const s = pose.s;
  return 1 - Math.exp(-15 * s) * Math.cos(21 * s);
}
export function cheeseMelt(M, pose) { return pose.landed ? clamp((pose.s - (M.meltDelay || 0)) / M.melt) : 0; }
const GOLD = { h0: 36, T: 0.75, flutter: 1, sway: 5, swayF: 6, squash: 0.05, freq: 14, damp: 10, kick: 0.2, land: 'sparkle' };
const EGG = { h0: 42, T: 0.3, squash: 0.32, freq: 13, damp: 4.2, kick: 1.1, land: 'egg' };
// 소스: 병이 들어오고(enter) → 왼쪽에서 오른쪽으로 짜고(pour) → 빠져나간다(exit). 착지 = 다 짠 순간
const SAUCE = { drizzle: true, enter: 0.16, pour: 0.5, exit: 0.22, T: 0.66, land: 'drops', kick: 0.3 };

export const MOTION = {
  beef: HEAVY, chicken: HEAVY, wagyu: HEAVY,
  lettuce: LEAF, gold: GOLD,
  cheddar: CHEESE, blue: { ...MEDIUM, land: 'bits' },
  egg: EGG, tomato: { ...MEDIUM, land: 'juice', pieces: 2, even: true },
  // 여러 조각으로 된 재료: 조각마다 따로 떨어진다
  onion: { ...MEDIUM, pieces: 4, land: 'bits' }, pickle: { ...MEDIUM, pieces: 3 }, mushroom: { ...MEDIUM, pieces: 3 },
  jalapeno: { ...MEDIUM, pieces: 4 }, avocado: { ...MEDIUM, pieces: 3, even: true }, truffle: { ...MEDIUM, pieces: 4, land: 'sparkle' },
  bacon: { ...MEDIUM, squash: 0.2, kick: 1.2 }, onionring: { ...MEDIUM, squash: 0.22, kick: 1.3 },
  ketchup: SAUCE, mustard: SAUCE, mayo: SAUCE, bbq: SAUCE, sriracha: SAUCE,
};
export const motionOf = (L, kind) => (kind === 'bun' ? BUN : MOTION[L.k] || MEDIUM);
export const PIECE_SPREAD = 0.24; // 첫 조각과 마지막 조각 사이 시간
// 레이어 전체가 다 내려앉기까지 걸리는 시간
export const totalTime = (M) => M.T + (M.pieces ? PIECE_SPREAD + 0.04 : 0);

// 시간 t(내려놓은 뒤 경과)에서의 상태
export function layerPose(M, t) {
  if (M.drizzle) {
    const done = t >= M.T;
    return { dx: 0, dy: 0, sx: 1, sy: 1, landed: done, settled: done, reveal: ease.inOutSine(clamp((t - M.enter) / M.pour)), fall: 1, s: t - M.T, t };
  }
  if (t < M.T) {
    const p = clamp(t / M.T);
    let dy, dx = 0, sx = 1, sy = 1;
    if (M.sheet) {
      // 툭: 중력 그대로 떨어지되, 얇은 한 장이라 늘어나거나 흔들리지 않음
      dy = -M.h0 * (1 - p * p);
    } else if (M.flutter) {
      // 공기 저항: 처음엔 조금 빨리, 끝에선 천천히 내려앉음
      dy = -M.h0 * (1 - ease.outQuart(p) * 0.35 - p * 0.65);
      const w = Math.sin(t * M.swayF * Math.PI);
      dx = w * M.sway * (1 - p);
      sx = 1 - 0.18 * Math.abs(w) * (1 - p); // 기울어지며 짧아 보이는 효과
    } else {
      dy = -M.h0 * (1 - p * p); // 중력 가속
      if (M.sway) dx = Math.sin(t * M.swayF) * M.sway * (1 - p);
      sy = 1 + 0.12 * p * p; // 떨어지며 살짝 늘어남
      sx = 1 - 0.05 * p * p;
    }
    return { dx, dy, sx, sy, landed: false, fall: p, s: -1 };
  }
  const s = t - M.T;
  const q = M.squash * Math.exp(-M.damp * s) * Math.cos(M.freq * s);
  const settled = Math.abs(q) < 0.006 && s > 0.1;
  return { dx: 0, dy: 0, sx: settled ? 1 : 1 + q * 0.75, sy: settled ? 1 : 1 - q, landed: true, fall: 1, s, settled };
}

// 아래 버거가 받는 충격 (s: 착지 후 경과)
export function kickAt(M, s) {
  if (s < 0 || s > 0.9 || !M.kick) return 0;
  return M.kick * Math.exp(-7 * s) * Math.cos(17 * s);
}

// 레이어를 임시 프레임에 그린 뒤 늘리거나 눌러서 옮겨 그린다
const SW = 80, SH = 56, AX = 40, AY = 44;
const scratch = new Frame(SW, SH);

function bounds(cx0 = 0, cx1 = SW - 1) {
  let x0 = SW, x1 = -1, y0 = SH, y1 = -1;
  for (let y = 0; y < SH; y++) for (let x = cx0; x <= cx1; x++) if (scratch.c[(y * SW + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 < 0 ? null : { x0, x1, y0, y1 };
}
// scratch의 [r.x0..r.x1] 영역을, 원래 기준점 (srcAX, AY)이 화면의 (ax, ay)에 오도록 그린다
function blit(f, r, srcAX, ax, ay, sx, sy, revealX = Infinity) {
  const dx0 = Math.floor(ax + (r.x0 - srcAX) * sx) - 1, dx1 = Math.ceil(ax + (r.x1 + 1 - srcAX) * sx) + 1;
  const dy0 = Math.floor(ay + (r.y0 - AY) * sy) - 1, dy1 = Math.ceil(ay + (r.y1 + 1 - AY) * sy) + 1;
  for (let Y = dy0; Y <= dy1; Y++)
    for (let X = dx0; X <= dx1; X++) {
      const u = Math.floor(srcAX + (X + 0.5 - ax) / sx), v = Math.floor(AY + (Y + 0.5 - ay) / sy);
      if (u < r.x0 || u > r.x1 || v < 0 || v >= SH || u >= revealX) continue;
      const i = v * SW + u, a = scratch.c[i * 4 + 3];
      if (!a) continue;
      const c = (scratch.c[i * 4] << 16) | (scratch.c[i * 4 + 1] << 8) | scratch.c[i * 4 + 2];
      if (a >= 255) f.px(X, Y, c); else f.blend(X, Y, c, a / 255);
      const l = i * 3;
      if (scratch.l[l] || scratch.l[l + 1] || scratch.l[l + 2]) {
        const j = f._i(X, Y);
        if (j >= 0) { f.l[j * 3] += scratch.l[l]; f.l[j * 3 + 1] += scratch.l[l + 1]; f.l[j * 3 + 2] += scratch.l[l + 2]; }
      }
    }
}

export function drawPosed(f, draw, cx, yb, pose, reveal = 1) {
  scratch.clear();
  draw(scratch, AX, AY);
  const r = bounds();
  if (!r) return;
  blit(f, r, AX, cx + pose.dx, yb + pose.dy, pose.sx, pose.sy, r.x0 + (r.x1 - r.x0 + 1) * reveal);
}

// 조각별 떨어지는 계획 (재료와 seed로 정해져서 매 프레임 같다)
function piecePlan(L, M, i, n) {
  const h = (k) => hash2(L.seed || 1, i * 7 + k, 91);
  // 떨어지는 순서를 섞는다
  const order = [...Array(n).keys()].sort((a, b) => hash2(L.seed || 1, a, 17) - hash2(L.seed || 1, b, 17)).indexOf(i);
  return {
    delay: (n > 1 ? order / (n - 1) : 0) * PIECE_SPREAD + h(1) * 0.04,
    M: { ...M, h0: M.h0 * (0.85 + 0.4 * h(2)), T: M.T * (0.9 + 0.25 * h(3)), squash: M.squash * (0.8 + 0.5 * h(4)) },
    drift: (h(5) - 0.5) * 10,
    spin: 9 + h(6) * 9,
    phase: h(7) * 6.28,
  };
}

// 조각마다 따로 떨어뜨린다. 반환: { landed: 새로 착지한 조각들의 화면 x, all: 전부 내려앉았는지, kick: 아래 버거 충격 }
export function drawPieces(f, draw, cx, yb, L, M, t) {
  scratch.clear();
  draw(scratch, AX, AY);
  const full = bounds();
  const out = { landed: [], all: true, settled: true, kick: 0 };
  if (!full) return out;
  const n = M.pieces;
  // 빈 세로줄로 조각 나누기 (붙어 있는 재료는 균등하게)
  let segs = [];
  if (!M.even) {
    let run = null;
    for (let x = full.x0; x <= full.x1 + 1; x++) {
      let any = false;
      if (x <= full.x1) for (let y = 0; y < SH; y++) if (scratch.c[(y * SW + x) * 4 + 3]) { any = true; break; }
      if (any && run == null) run = x;
      if (!any && run != null) { segs.push([run, x - 1]); run = null; }
    }
  }
  if (segs.length !== n) {
    segs = [];
    const w = (full.x1 - full.x0 + 1) / n;
    for (let i = 0; i < n; i++) segs.push([Math.round(full.x0 + i * w), Math.round(full.x0 + (i + 1) * w) - 1]);
  }
  L.pl = L.pl || 0;
  segs.forEach(([a, b], i) => {
    const plan = piecePlan(L, M, i, n);
    const tt = t - plan.delay;
    if (tt < 0) { out.all = false; out.settled = false; return; }
    const pose = layerPose(plan.M, tt);
    const r = bounds(a, b);
    if (!r) return;
    const pcx = (a + b + 1) / 2;
    let { sx, sy, dx, dy } = pose;
    if (!pose.landed) {
      const p = pose.fall;
      dx += plan.drift * (1 - p) * (1 - p);
      // 떨어지며 빙글 뒤집히는 느낌 (가로로 좁아졌다 넓어졌다)
      sx *= 1 - 0.45 * (1 - Math.abs(Math.cos(tt * plan.spin + plan.phase))) * (1 - p);
      out.all = false;
    } else if (!(L.pl & (1 << i))) {
      L.pl |= 1 << i;
      out.landed.push(cx + (pcx - AX));
    }
    if (!pose.settled) out.settled = false;
    out.kick += kickAt({ kick: M.kick / n * 1.6 }, pose.s);
    blit(f, r, pcx, cx + (pcx - AX) + dx, yb + dy, sx, sy);
  });
  return out;
}

// 소스 병의 위치 (t: 시작 후 경과). 왼쪽 끝 x0에서 오른쪽 끝 x1까지 지나간다
export function bottlePath(M, t, x0, x1, tipY) {
  if (t < M.enter) {
    const p = ease.outQuart(clamp(t / M.enter));
    return { x: x0 - 14 * (1 - p), y: tipY - 34 * (1 - p), squeeze: 0, pouring: false, visible: true };
  }
  if (t < M.enter + M.pour) {
    const p = (t - M.enter) / M.pour;
    const x = x0 + (x1 - x0) * ease.inOutSine(p);
    const squeeze = Math.min(1, p * 5) * (0.8 + 0.2 * Math.sin(t * 40));
    return { x, y: tipY + Math.sin(p * Math.PI * 3) * 0.8, squeeze, pouring: true, p, visible: true };
  }
  const e = t - M.enter - M.pour;
  if (e > M.exit) return { visible: false };
  const p = ease.inQuad(clamp(e / M.exit));
  return { x: x1 + 16 * p, y: tipY - 44 * p, squeeze: 0.6 * (1 - p), pouring: false, visible: true, tail: e };
}
