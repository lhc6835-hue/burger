import { Screen, Frame, Rng, hex, H, clamp, lerp, ease, hash2, vnoise, mix, pickStep, shade, TAU, frameToCanvas } from './engine.js';
import { Particles, Lights, K, flare, sparkle } from './fx.js';
import { topProfile, shiftedProfile, settleStack, drawLayerG, drawLayer, drawBurger, drawPattyTop, drawBunTop, drawBottleDown, stackHeight, layerH, ingredientIcon, burgerCanvas, crumbRamp, pattyRamp, PALETTE, SAUCE } from './sprites.js';
import { motionOf, layerPose, kickAt, drawPosed, drawPieces, bottlePath, totalTime, cheeseBend, cheeseMelt } from './motion.js';
import { INGS, ING_KEYS, STARTER, UPGRADES, GRADES, CATALOG, BY_ID, classify, salePrice, doneCat, PATTY_MAX, DONE_CUT, toastCat, recipe, ingName, ingDesc, gradeName, upName, upDesc, doneLabel, toastLabel, pattyShort, nameOf, subOf, descOf, hintOf, buildOf } from './data.js';
import { t, getLang, setLang, numLocale } from './i18n.js';
import { unlock as audioUnlock, sizzle, fireLevel, sfx, setEnabled, setMusic } from './audio.js';
import { installUiArt, icon, setFavicon } from './ui-art.js';

installUiArt();

const $ = (s) => document.querySelector(s);
const fmt = (n) => Math.round(n).toLocaleString(numLocale());
const rng = new Rng(20261201);
let uid = 1;

// ───────── 저장 ─────────
const SAVE_KEY = 'burger-collector-v1';
const defaultState = () => ({
  coins: 0, unlocked: Object.fromEntries(STARTER.map((k) => [k, 1])), slots: 2, heat: 0, thermo: false,
  found: {}, hints: {}, served: 0, earned: 0, sound: true, music: true, goal: 0, flags: {}, eggs: {}, unseen: 0, tutorial: true,
});
let S = defaultState();
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) S = Object.assign(defaultState(), JSON.parse(raw));
} catch (e) { /* 저장소 없음 */ }
// 예전 도감 번호 체계로 저장된 기록을 새 도감으로 옮긴다
(function migrate() {
  for (const id of Object.keys(S.found)) {
    if (BY_ID[id]) continue;
    const r = S.found[id];
    delete S.found[id];
    const e = r.stack ? classify(r.stack).entry : null;
    if (!e) continue;
    const cur = S.found[e.id];
    if (!cur) S.found[e.id] = r;
    else { cur.n += r.n; if (r.best > cur.best) { cur.best = r.best; cur.stack = r.stack; } }
  }
  for (const id of Object.keys(S.hints)) if (!BY_ID[id]) delete S.hints[id];
})();
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) { /* 무시 */ } }

// 첫 버거 안내 중에는 불을 2배로 (기다리는 시간 줄이기)
const heatMult = () => UPGRADES.heat.mult[S.heat] * (S.tutorial ? 2 : 1);
const MAX_LAYERS = 30;

// ───────── 주방 상태 ─────────
let grill = new Array(6).fill(null);
const board = { layers: [], lid: null, leaving: [] };

// ───────── 토스트 ─────────
function toast(msg, ms = 2200) {
  const el = document.createElement('div');
  el.className = 'toast f-paper';
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
}

// ───────── 그릴 장면 ─────────
const GW = 184, GH = 124, GC = 92;
const grillScr = new Screen($('#grill'), GW, GH);
const gParts = new Particles(rng), gLights = new Lights();
const STEEL = H(['#0d0e11', '#15161b', '#1d1f25', '#262930', '#31353e', '#434855', '#5d6372']);
const PLATE_TOP = 18, PLATE_BOT = 106;

function slotPos(i, n) {
  if (n <= 3) {
    const xs = n === 1 ? [GC] : n === 2 ? [60, 124] : [36, 92, 148];
    return { x: xs[i], y: 64 };
  }
  const topN = Math.ceil(n / 2), botN = n - topN;
  const row = i < topN ? 0 : 1, k = row ? i - topN : i, m = row ? botN : topN;
  const xs = m === 2 ? [60, 124] : [36, 92, 148];
  return { x: xs[k], y: row ? 86 : 42 };
}

// 픽셀 배경: 타일 벽, 나무 카운터
const WALL = H(['#1a0f08', '#24150d', '#2d1a10', '#372014', '#42281a']);
function paintWall(f, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++) {
      const row = Math.floor(y / 8), bx = (x + (row & 1 ? 8 : 0)) % 16, by = y % 8;
      let c;
      if (by === 7 || bx === 15) c = WALL[0];
      else c = pickStep(WALL, 2 + (by === 0 ? 1 : 0) + (bx === 0 ? 0.6 : 0) - (by === 6 ? 1 : 0) + (hash2((x + (row & 1 ? 8 : 0)) >> 4, row, 5) - 0.5) * 0.9);
      f.px(x, y, c);
    }
}
const WOOD = H(['#2a160a', '#46260f', '#5e3416', '#76441e', '#8e5628']);
function paintCounter(f, y0, w, h) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = 0; x < w; x++) {
      const dy = y - y0;
      let st = dy === 0 ? 4.4 : dy === 1 ? 3.6 : dy === 3 ? 0.4 : 2.2 - dy * 0.06 + (vnoise(x * 0.05, dy * 0.7, 4) - 0.5) * 1.3;
      if (dy > 3 && (dy - 4) % 9 === 8) st = 0.6;
      f.px(x, y, pickStep(WOOD, st));
    }
}

let grillStatic = null;
function buildGrillStatic() {
  const f = new Frame(GW, GH);
  paintWall(f, 0, 0, GW, GH);
  // 후드
  for (let y = 0; y < 8; y++) for (let x = 0; x < GW; x++) {
    let st = y === 7 ? 0 : y === 6 ? 1.2 : 3.6 - y * 0.3 - x / GW * 0.8;
    if (y > 1 && y < 5 && x % 12 > 2 && x % 12 < 9) st = y === 2 ? 0.4 : 1; // 환기구
    f.px(x, y, pickStep(STEEL, st));
  }
  for (let y = PLATE_BOT + 13; y < GH; y++) for (let x = 0; x < GW; x++) f.px(x, y, pickStep(WOOD, y === PLATE_BOT + 13 ? 4 : 2 - (y - PLATE_BOT - 13) * 0.4));
  // 뒷벽 받침
  for (let y = PLATE_TOP - 6; y < PLATE_TOP; y++) {
    const half = 77;
    for (let x = GC - half; x < GC + half; x++) {
      const st = y === PLATE_TOP - 6 ? 6 : y === PLATE_TOP - 5 ? 5 : y === PLATE_TOP - 1 ? 1 : 3.2 - (x - GC) / half * 0.6;
      f.px(x, y, pickStep(STEEL, st));
    }
  }
  // 철판: 결 방향 브러시 + 위쪽에 후드 조명 반사 띠
  for (let y = PLATE_TOP; y < PLATE_BOT; y++) {
    const v = (y - PLATE_TOP) / (PLATE_BOT - PLATE_TOP);
    const half = lerp(78, 88, v);
    const x0 = Math.round(GC - half), x1 = Math.round(GC + half) - 1;
    const rowJit = (hash2(0, y, 7) - 0.5) * 0.25;
    for (let x = x0; x <= x1; x++) {
      const u = (x - x0) / (x1 - x0);
      const refl = Math.exp(-Math.pow((v - 0.12) / 0.07, 2)) * 1.1 * (1 - Math.abs(u - 0.45));
      let st = 2.2 + (1 - v) * 0.5 - (u - 0.4) * 0.6 + rowJit + refl + (hash2(x >> 3, y, 3) - 0.5) * 0.12;
      let c = pickStep(STEEL, st);
      if (x === x0) c = STEEL[5];
      else if (x === x0 + 1) c = STEEL[4];
      else if (x === x1) c = STEEL[1];
      if (y === PLATE_TOP) c = STEEL[6];
      if (y >= PLATE_BOT - 3 && y < PLATE_BOT - 1) c = y === PLATE_BOT - 3 ? STEEL[0] : STEEL[1]; // 기름 홈
      f.px(x, y, c);
    }
  }
  // 앞쪽 판
  for (let y = PLATE_BOT; y < PLATE_BOT + 13; y++) {
    const half = 90;
    for (let x = GC - half; x < GC + half; x++) {
      const v = (y - PLATE_BOT) / 13;
      let st = y === PLATE_BOT ? 6 : y === PLATE_BOT + 1 ? 5 : y === PLATE_BOT + 12 ? 0 : 3.4 - v * 1.6 - (x - GC) / half * 0.4;
      if (x === GC - half || x === GC + half - 1) st = 1;
      f.px(x, y, pickStep(STEEL, st));
    }
  }
  // 노브
  for (const kx of [36, GC, 148]) {
    f.ellipse(kx, PLATE_BOT + 7, 4, 4, (nx, ny) => pickStep(H(['#07070a', '#121318', '#1f2129', '#30333d', '#4a4e5a']), 2.4 - nx * 1.3 - ny * 1.3));
    f.px(kx, PLATE_BOT + 4, hex('#ff5a3c'));
    f.light(kx, PLATE_BOT + 4, hex('#ff5a3c'), 0.5);
    f.glow(kx, PLATE_BOT + 4, 4, hex('#ff5a3c'), 0.2);
  }
  grillStatic = f;
}

function slotAt(px, py) {
  for (let i = 0; i < S.slots; i++) {
    const p = slotPos(i, S.slots);
    if (Math.abs(px - p.x) < 22 && Math.abs(py - p.y) < 14) return i;
  }
  return -1;
}

let spawnAcc = new Map();
function every(key, rate, dt, fn) {
  let a = (spawnAcc.get(key) || 0) + rate * dt;
  while (a >= 1) { fn(); a -= 1; }
  spawnAcc.set(key, a);
}

// 탄 다음 단계: 불길의 세기 (불붙음에서 최대, 숯에서 잦아들고, 재가 되면 꺼짐)
const flameI = (v) => clamp((v - 1.05) / 0.08) * (1 - 0.75 * clamp((v - 1.3) / 0.15)) * (1 - clamp((v - 1.5) / 0.15));
// 단계가 바뀌는 순간의 연출
function pattyStages(it, p) {
  const v = Math.max(it.a, it.b);
  if (v >= DONE_CUT[4] && !it.lit) { it.lit = true; fireBurst(p.x, p.y); sfx.ignite(); egg('fine'); }
  if (v >= DONE_CUT[5] && !it.charred) {
    it.charred = true;
    for (let k = 0; k < 10; k++) gParts.spawn({ kind: K.SMOKE, x: p.x + rng.range(-12, 12), y: p.y - 3, vx: rng.range(-8, 8), vy: rng.range(-35, -18), size: rng.range(3, 5), life: rng.range(1.6, 2.6), dark: 1, alpha: 0.45 });
  }
  if (v >= DONE_CUT[6] && !it.ashed) {
    it.ashed = true;
    sfx.land('leaf');
    for (let k = 0; k < 22; k++) gParts.spawn({ kind: K.CRUMB, x: p.x + rng.range(-14, 14), y: p.y + rng.range(-4, 3), vx: rng.range(-30, 30), vy: rng.range(-50, -15), g: -12, drag: 1.5, life: rng.range(1.2, 2.2), color: rng.pick([0x8c8682, 0xaea8a3, 0x6a6461, 0xcfcac5]) });
  }
}
// 단계별로 계속 나오는 효과
function stageFx(it, p, dt, v) {
  const I = flameI(v);
  if (I > 0.05) {
    every(`fe${it.id}`, 16 * I, dt, () => gParts.spawn({ kind: K.EMBER, x: p.x + rng.range(-13, 13), y: p.y - rng.range(2, 10), vx: rng.range(-12, 12), vy: rng.range(-70, -30), life: rng.range(0.6, 1.4) }));
    every(`fs${it.id}`, 7 * I, dt, () => gParts.spawn({ kind: K.SMOKE, x: p.x + rng.range(-10, 10), y: p.y - 12, vx: rng.range(-6, 6), vy: rng.range(-34, -20), drag: 0.3, size: rng.range(3, 5), life: rng.range(1.8, 2.8), dark: 1, alpha: 0.42 }));
  }
  if (v >= DONE_CUT[5] && v < DONE_CUT[6]) {
    every(`cs${it.id}`, 2.5, dt, () => gParts.spawn({ kind: K.SMOKE, x: p.x + rng.range(-10, 10), y: p.y - 2, vx: rng.range(-4, 4), vy: rng.range(-22, -12), size: rng.range(2, 3.5), life: rng.range(1.6, 2.4), dark: 0.7, alpha: 0.3 }));
    every(`ce${it.id}`, 1.5, dt, () => gParts.spawn({ kind: K.EMBER, x: p.x + rng.range(-12, 12), y: p.y + rng.range(-3, 3), vx: rng.range(-6, 6), vy: rng.range(-30, -12), life: rng.range(0.5, 1) }));
  }
  if (v >= DONE_CUT[6]) {
    every(`ash${it.id}`, 2, dt, () => gParts.spawn({ kind: K.CRUMB, x: p.x + rng.range(-12, 12), y: p.y - rng.range(0, 3), vx: rng.range(-10, 10), vy: rng.range(-25, -10), g: -8, drag: 1.2, life: rng.range(1.2, 2), color: rng.pick([0x8c8682, 0xaea8a3, 0xcfcac5]) }));
  }
}
// 패티 위 불길 (픽셀로 그린 불꽃 혀)
const FLAME = H(['#fff6c8', '#ffd04a', '#ff8a24', '#e0400e', '#8a1a06']);
function drawFlames(f, cx, cy, I, time, seed) {
  if (I <= 0.02) return;
  for (let x = -15; x <= 15; x++) {
    const prof = 1 - (x / 16) ** 2;
    const n = vnoise(x * 0.35 + seed, time * 7) * 0.7 + vnoise(x * 0.9 + seed * 2, time * 11) * 0.3;
    const hgt = I * prof * (6 + 13 * n);
    for (let y = 0; y < hgt; y++) {
      const u = y / hgt;
      const sway = Math.round(Math.sin(time * 9 + y * 0.45 + x * 0.7) * u * 1.6);
      const c = FLAME[Math.min(4, Math.floor(u * 4.6))];
      const X = cx + x + sway, Y = cy - 1 - y;
      f.dot(X, Y, c, u > 0.75 ? (1 - u) * 4 : 1);
      if ((x + y) % 2 === 0) f.light(X, Y, c, 0.1 * (1 - u));
    }
  }
  f.glow(cx, cy - 8, 34, 0xff7a24, 0.45 * I);
}

function updateGrill(dt, time) {
  let heatSum = 0, fireSum = 0;
  const hm = heatMult();
  for (let i = 0; i < S.slots; i++) {
    const it = grill[i];
    if (!it) continue;
    const p = slotPos(i, S.slots);
    if (it.flipT >= 0) {
      it.flipT += dt;
      if (it.flipT >= 0.42) {
        it.flipT = -1;
        [it.a, it.b] = [it.b, it.a];
        // 착지: 치익
        for (let k = 0; k < 14; k++) {
          const g = rng.range(0, TAU);
          gParts.spawn({ kind: K.SPARK, x: p.x + Math.cos(g) * 14, y: p.y + Math.sin(g) * 6, vx: Math.cos(g) * rng.range(40, 110), vy: rng.range(-140, -50), g: 520, life: rng.range(0.25, 0.55), color: 0xfff1b8, color2: 0xff9a3a, floor: p.y + 9 });
        }
        for (let k = 0; k < 6; k++) gParts.spawn({ kind: K.VAPOUR, x: p.x + rng.range(-12, 12), y: p.y - 2, vx: rng.range(-8, 8), vy: rng.range(-35, -18), size: rng.range(2.5, 4), life: rng.range(0.7, 1.2), alpha: 0.32 });
        gLights.add(p.x, p.y, 34, hex('#ffb35a'), 0.6, 0.35, 0.5);
      }
      continue;
    }
    const isP = it.kind === 'patty';
    if (isP) {
      it.a = Math.min(PATTY_MAX, it.a + 0.062 * hm * dt);
      // 불이 붙으면 윗면으로 번진다
      if (it.a > DONE_CUT[4]) it.b = Math.min(PATTY_MAX, it.b + 0.062 * hm * dt * 0.85);
      pattyStages(it, p);
    } else it.t = Math.min(1.4, it.t + 0.07 * hm * dt);
    const cook = isP ? it.a : it.t;
    heatSum += isP ? (cook < DONE_CUT[4] ? 1 : 0.4) : 0.5;
    if (isP && cook >= DONE_CUT[4]) { fireSum += flameI(cook); stageFx(it, p, dt, cook); }
    // 기름 튐 (탄 다음부터는 기름이 다 빠져서 없음)
    if (cook < DONE_CUT[4]) every(`sp${it.id}`, (isP ? 7 : 1.5) * hm * clamp(0.4 + cook), dt, () => {
      const g = rng.range(Math.PI * 0.9, Math.PI * 2.1);
      gParts.spawn({ kind: K.SPARK, x: p.x + Math.cos(g) * rng.range(8, 15), y: p.y + Math.sin(g) * 6, vx: Math.cos(g) * rng.range(15, 50), vy: rng.range(-120, -45), g: 520, life: rng.range(0.3, 0.6), color: 0xfff1b8, color2: 0xff9a3a, floor: p.y + 9, tail: 0.025 });
    });
    // 김
    if (cook < 0.5) every(`st${it.id}`, 2.8, dt, () => gParts.spawn({ kind: K.VAPOUR, x: p.x + rng.range(-12, 12), y: p.y - 1, vx: rng.range(-4, 4), vy: rng.range(-32, -18), drag: 0.6, size: rng.range(2, 3.6), life: rng.range(0.9, 1.5), alpha: 0.26 }));
    // 연기
    if (cook > 0.52 && cook < DONE_CUT[4]) every(`sm${it.id}`, (cook - 0.45) * 9, dt, () => gParts.spawn({ kind: K.SMOKE, x: p.x + rng.range(-11, 11), y: p.y - 2, vx: rng.range(-5, 5), vy: rng.range(-26, -14), drag: 0.4, size: rng.range(2.4, 4.2), life: rng.range(1.6, 2.6), dark: clamp((cook - 0.68) * 2.6), alpha: 0.3 + clamp(cook - 0.6) * 0.4 }));
    // 불씨
    if (cook > 0.86 && cook < DONE_CUT[4]) every(`em${it.id}`, 3, dt, () => gParts.spawn({ kind: K.EMBER, x: p.x + rng.range(-12, 12), y: p.y + rng.range(-3, 4), vx: rng.range(-8, 8), vy: rng.range(-40, -20), life: rng.range(0.6, 1.2) }));
  }
  gParts.update(dt); gLights.update(dt);
  sizzle(heatSum * hm, dt);
  fireLevel(fireSum);
}

function drawGrill(time) {
  const f = grillScr.f;
  if (!grillStatic) buildGrillStatic();
  f.c.set(grillStatic.c); f.l.set(grillStatic.l);
  // 열기 웅덩이
  const flick = 0.85 + Math.sin(time * 2.3) * 0.08 + Math.sin(time * 5.1) * 0.05;
  f.glow(GC, 96, 96, hex('#ff6a1c'), 0.08 * flick * (0.7 + 0.3 * heatMult()), 0.35);
  for (let i = 0; i < S.slots; i++) {
    const p = slotPos(i, S.slots);
    const it = grill[i];
    if (!it) {
      // 빈 자리 표시
      for (let a = 0; a < TAU; a += 0.09) f.dot(p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 7.5, STEEL[5], 0.35);
      continue;
    }
    const cook = it.kind === 'patty' ? it.a : it.t;
    f.glow(p.x, p.y + 2, 26, hex('#ff7a2a'), 0.16 + 0.08 * Math.sin(time * 6 + it.id), 0.45);
    // 기름 그림자
    f.ellipse(p.x + 1, p.y + 4, 17, 6, (nx, ny, x, y) => mix(STEEL[0], 0x1e1208, 0.4), 0.7);
    if (it.kind === 'patty') {
      if (it.flipT >= 0) {
        const ph = it.flipT / 0.42;
        const lift = Math.sin(ph * Math.PI) * 18;
        const sq = Math.abs(Math.cos(ph * Math.PI));
        drawPattyTop(f, it, p.x, p.y - lift, Math.max(0.12, sq), ph, time);
        drawFlames(f, p.x, p.y - lift, flameI(Math.max(it.a, it.b)) * sq, time, it.seed % 50);
      } else {
        drawPattyTop(f, it, p.x, p.y, 1, -1, time);
        drawFlames(f, p.x, p.y, flameI(Math.max(it.a, it.b)), time, it.seed % 50);
      }
    } else drawBunTop(f, it, p.x, p.y);
    if (cook > 0.86 && cook < 1.65) f.glow(p.x, p.y, 18, hex('#ff3a10'), 0.12 + 0.08 * Math.sin(time * 9 + it.id));
  }
  gParts.draw(f);
  gLights.draw(f);
  grillScr.present(null);
}

// 그릴 위 컨트롤 (HTML 오버레이)
function renderSlotUi() {
  const ui = $('#slotUi');
  ui.innerHTML = '';
  for (let i = 0; i < S.slots; i++) {
    const it = grill[i];
    if (!it) continue;
    const p = slotPos(i, S.slots);
    const isP = it.kind === 'patty';
    const head = document.createElement('div');
    head.className = 'slot head';
    head.style.left = `${(p.x / GW) * 100}%`;
    head.style.top = `${((p.y - 11) / GH) * 100}%`;
    head.dataset.i = i;
    head.innerHTML = `<div class="lbl" data-lbl></div>${S.thermo ? `<div class="gauge ${isP ? '' : 'bun'}"><i data-m></i>${isP ? '<i class="under" data-u></i>' : ''}</div>` : ''}`;
    const el = document.createElement('div');
    el.className = 'slot foot';
    el.style.left = `${(p.x / GW) * 100}%`;
    el.style.top = `${((p.y + 11) / GH) * 100}%`;
    el.dataset.i = i;
    el.innerHTML = `<div class="ctl">
        ${isP ? `<button class="f-dark" data-act="flip" title="${t('flip')}">${icon('flip', 1)}<span>${t('flip')}</span></button>` : ''}
        <button class="f-btn" data-act="up" title="${t('up')}">${icon('up', 1)}<span>${t('up')}</span></button>
        <button class="f-dark" data-act="trash" title="${t('trash')}">${icon('x', 1)}</button>
      </div>`;
    ui.appendChild(head);
    ui.appendChild(el);
  }
  refreshSlotUi();
}
function refreshSlotUi() {
  document.querySelectorAll('#slotUi .slot.head').forEach((el) => {
    const it = grill[+el.dataset.i];
    if (!it) return;
    const isP = it.kind === 'patty';
    const lbl = el.querySelector('[data-lbl]');
    if (isP) {
      const v = (it.a + it.b) / 2;
      if (S.thermo) {
        // 게이지와 단계 이름은 '탄'까지. 그 너머는 숫자만 계속 올라간다
        lbl.textContent = `${pattyShort(it.k)} · ${doneLabel(Math.min(4, doneCat(v)))} ${Math.round(v * 100)}`;
        const m = el.querySelector('[data-m]');
        m.style.left = `${clamp(v) * 100}%`;
        m.classList.toggle('over', v > 1);
        el.querySelector('[data-u]').style.left = `${clamp(it.a) * 100}%`;
      } else lbl.textContent = pattyShort(it.k);
    } else {
      if (S.thermo) {
        lbl.textContent = `${ingName(it.k)} · ${toastLabel(toastCat(it.t))}`;
        el.querySelector('[data-m]').style.left = `${clamp(it.t) * 100}%`;
      } else lbl.textContent = ingName(it.k);
    }
  });
}

$('#slotUi').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const i = +b.closest('.slot').dataset.i;
  slotAction(i, b.dataset.act);
});
$('#grill').addEventListener('click', (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  const i = slotAt(((e.clientX - r.left) / r.width) * GW, ((e.clientY - r.top) / r.height) * GH);
  if (i >= 0 && grill[i] && grill[i].kind === 'patty') slotAction(i, 'flip');
});

function slotAction(i, act) {
  const it = grill[i];
  if (!it) return;
  audioUnlock();
  if (act === 'flip') {
    if (it.flipT >= 0) return;
    it.flipT = 0;
    it.flips = (it.flips || 0) + 1;
    const nowT = nowS();
    it.flipTimes = (it.flipTimes || []).filter((x) => nowT - x < 4).concat(nowT);
    if (it.flipTimes.length >= 5) { it.flipTimes = []; egg('juggle'); }
    sfx.flip();
  } else if (act === 'up') {
    if (it.flipT >= 0) return;
    const ok = it.kind === 'patty' ? addToBoard({ k: it.k, a: it.a, b: it.b }) : addBun(it.k, it.t);
    if (!ok) return;
    const p = slotPos(i, S.slots);
    for (let k = 0; k < 5; k++) gParts.spawn({ kind: K.VAPOUR, x: p.x + rng.range(-10, 10), y: p.y - 2, vy: rng.range(-40, -20), size: rng.range(2, 3.5), life: 0.8, alpha: 0.3 });
    grill[i] = null;
    renderSlotUi();
  } else if (act === 'trash') {
    grill[i] = null;
    sfx.trash();
    renderSlotUi();
  }
}

function putOnGrill(k) {
  const i = grill.slice(0, S.slots).findIndex((x) => !x);
  if (i < 0) { toast(t('toast.full')); sfx.error(); return; }
  const kind = INGS[k].kind;
  grill[i] = { id: uid++, k, kind, a: 0, b: 0, t: 0, flipT: -1, seed: rng.int(1, 9999) };
  sfx.place();
  const p = slotPos(i, S.slots);
  for (let n = 0; n < 10; n++) {
    const g = rng.range(Math.PI, TAU);
    gParts.spawn({ kind: K.SPARK, x: p.x + Math.cos(g) * 12, y: p.y + Math.sin(g) * 5, vx: Math.cos(g) * rng.range(20, 70), vy: rng.range(-130, -50), g: 520, life: rng.range(0.25, 0.5), color: 0xfff1b8, color2: 0xff9a3a, floor: p.y + 9 });
  }
  gLights.add(p.x, p.y, 30, hex('#ffb35a'), 0.5, 0.4, 0.5);
  renderSlotUi();
}

// ───────── 조립대 ─────────
const BW = 96, BH = 136, PLATE_Y = 118, BC = 48;
const boardScr = new Screen($('#board'), BW, BH);
const bParts = new Particles(rng);
let boardCam = 0, boardBg = null;
const PLATE = H(['#6f7582', '#9ea5b2', '#c9ced6', '#e6e9ee', '#f7f8fa', '#ffffff']);

function drawPlate(f, cx, cy, rx) {
  // 그림자
  for (let y = 0; y < 4; y++) for (let x = -rx + 2; x <= rx - 2; x++) if (Math.abs(x) < (rx - 2) * Math.sqrt(1 - (y / 4) ** 2)) f.blend(cx + x, cy + 6 + y, 0x000000, 0.25);
  f.ellipse(cx, cy + 2, rx, 6, (nx, ny) => pickStep(PLATE, 3.2 - nx * 0.8 - ny * 1.8));
  f.ellipse(cx, cy + 1, rx - 1, 4.6, (nx, ny) => pickStep(PLATE, 4.2 - nx * 0.6 - ny * 0.6));
  f.ellipse(cx, cy + 1.5, rx * 0.62, 3, (nx, ny) => pickStep(PLATE, 3 + ny * 1.2 - nx * 0.4));
  for (let x = -rx + 4; x < -rx + 14; x++) f.dot(cx + x, cy - 2, 0xffffff, 0.8);
}

function boardStack() {
  const L = [...board.layers];
  return L;
}

let serving = false;
const nowS = () => performance.now() / 1000;
function addBun(k, tv) {
  if (serving) return false;
  if (!board.layers.length) {
    board.layers.push({ k, r: 'bot', t: tv, seed: rng.int(1, 9999), at: nowS() });
    board.lid = { k, t: tv, seed: rng.int(1, 9999) };
    afterBoardChange();
    return true;
  }
  if (board.layers.length >= MAX_LAYERS - 1) { toast(t('toast.max')); sfx.error(); return false; }
  board.layers.push({ k, r: 'mid', t: tv, seed: rng.int(1, 9999), at: nowS() });
  toast(t('toast.mid'));
  afterBoardChange();
  return true;
}
function addToBoard(L) {
  if (serving) return false;
  if (!board.layers.length) { toast(t('toast.needBun')); sfx.error(); return false; }
  if (board.layers.length >= MAX_LAYERS - 1) { toast(t('toast.max')); sfx.error(); return false; }
  board.layers.push({ ...L, seed: rng.int(1, 9999), at: nowS() });
  afterBoardChange();
  return true;
}
function afterBoardChange() {
  const n = board.layers.length + (board.lid ? 1 : 0);
  $('#layerCount').textContent = t('layers', { n, max: MAX_LAYERS });
  const lid = $('#lidInfo');
  if (!board.layers.length) {
    lid.innerHTML = t('board.start');
  } else if (!board.lid) {
    lid.innerHTML = '';
  } else if (board.layers.length === 1) {
    lid.innerHTML = t('board.next', { lid: `${ingName(board.lid.k)} (${toastLabel(toastCat(board.lid.t))})` });
  } else {
    lid.innerHTML = t('board.lid', { lid: `${ingName(board.lid.k)} (${toastLabel(toastCat(board.lid.t))})` });
  }
  $('#serveBtn').disabled = !board.layers.length || serving;
  $('#popBtn').disabled = !board.layers.length || serving;
  $('#clearBtn').disabled = !board.layers.length || serving;
}

// 소스 병: 거꾸로 들고 꾹 짜면서 왼쪽에서 오른쪽으로 지나간다
function drawSauceBottle(f, L, M, pose, topY, now) {
  const t = pose.t;
  const tipY = topY - 9;
  const bp = bottlePath(M, t, BC - 21, BC + 21, tipY);
  if (!bp.visible) return;
  const ramp = SAUCE[L.k];
  if (bp.pouring && !L.squirted) { L.squirted = true; sfx.squirt(L.k); }
  const bx = Math.round(bp.x), by = Math.round(bp.y);
  // 소스 줄기: 노즐에서 버거 윗면까지, 살짝 흔들리며
  if (bp.pouring) {
    for (let y = by + 1; y < topY; y++) {
      const wob = Math.round(Math.sin(now * 38 + y * 0.9) * 0.6);
      f.px(bx + wob, y, ramp[2]);
      if (y < by + 4) f.px(bx + wob - 1, y, ramp[3]);
    }
    // 떨어지는 지점에서 튀는 방울
    if (rng.chance(0.35)) bParts.spawn({ kind: K.CRUMB, x: bx, y: topY - 1, vx: rng.range(-35, 35), vy: rng.range(-45, -15), g: 380, life: rng.range(0.2, 0.4), color: ramp[rng.int(1, 3)], floor: topY + 1 });
    f.px(bx - 1, topY - 1, ramp[2]); f.px(bx + 1, topY - 1, ramp[1]);
  } else if (bp.tail != null && bp.tail < 0.12) {
    // 마지막 한 방울
    const dropY = Math.round(by + 2 + (bp.tail / 0.12) * (topY - by - 2));
    f.px(bx - 16 * 0, dropY, ramp[2]); f.px(bx, dropY + 1, ramp[1]);
  }
  drawBottleDown(f, L.k, bx, by, bp.squeeze);
}

// 조각 하나가 착지할 때 (작은 효과)
function onPieceLand(L, M, x, y, depth) {
  const color = M.land === 'juice' ? 0xf05e44 : LAND_COLOR(L);
  for (let k = 0; k < 2; k++) bParts.spawn({ kind: M.land === 'juice' ? K.SPARK : K.CRUMB, x: x + rng.range(-4, 4), y: y + 1, vx: rng.range(-35, 35), vy: rng.range(-60, -20), g: 420, life: rng.range(0.25, 0.5), color, color2: 0x9a1a1c, floor: PLATE_Y + 2, tail: 0.015, lit: false });
  if (M.land === 'sparkle') bParts.spawn({ kind: K.STAR, x, y: y - 1, life: 0.5, size: 1, color: 0xffe8c0 });
  sfx.piece(L.k, depth);
}

// 착지 효과: 파티클과 소리
const LAND_COLOR = (L) => (PALETTE[{ onionring: 'ring', egg: 'eggW' }[L.k] || L.k] || SAUCE[L.k] || [0, 0, 0xd9b98a])[2];
function onLand(L, M, kind, y, depth) {
  const n = (c) => c;
  const spawnBits = (cnt, color, opt = {}) => {
    for (let k = 0; k < cnt; k++) bParts.spawn(Object.assign({ kind: K.CRUMB, x: BC + rng.range(-20, 20), y: y + rng.range(-1, 1), vx: rng.range(-45, 45), vy: rng.range(-70, -25), g: 420, life: rng.range(0.35, 0.7), color, floor: PLATE_Y + 2 }, opt));
  };
  switch (M.land) {
    case 'grease': {
      const cooked = (L.a + L.b) / 2 > 0.15;
      for (let k = 0; k < 7; k++) {
        const side = rng.chance(0.5) ? -1 : 1;
        bParts.spawn({ kind: K.SPARK, x: BC + side * rng.range(14, 22), y: y + 2, vx: side * rng.range(30, 80), vy: rng.range(-110, -50), g: 520, life: rng.range(0.25, 0.45), color: cooked ? 0xfff1b8 : 0xf6a3ad, color2: cooked ? 0xff9a3a : 0xb53c4f, floor: PLATE_Y + 2, tail: 0.02, lit: cooked });
      }
      if (cooked) for (let k = 0; k < 4; k++) bParts.spawn({ kind: K.VAPOUR, x: BC + rng.range(-16, 16), y: y - 2, vy: rng.range(-30, -16), size: rng.range(2, 3.4), life: 0.9, alpha: 0.28 });
      break;
    }
    case 'crumbs': spawnBits(8, crumbRamp(L.t)[2]); break;
    case 'bits': spawnBits(4, LAND_COLOR(L)); break;
    case 'leaf': spawnBits(4, LAND_COLOR(L), { vx: rng.range(-25, 25), vy: rng.range(-40, -15), g: 160, drag: 2, life: 0.8 }); break;
    case 'juice':
      for (let k = 0; k < 5; k++) bParts.spawn({ kind: K.SPARK, x: BC + rng.range(-16, 16), y: y + 1, vx: rng.range(-60, 60), vy: rng.range(-90, -40), g: 480, life: rng.range(0.2, 0.4), color: 0xf05e44, color2: 0x9a1a1c, floor: PLATE_Y + 2, tail: 0.015, lit: false });
      break;
    case 'sparkle':
      for (let k = 0; k < 5; k++) bParts.spawn({ kind: K.STAR, x: BC + rng.range(-20, 20), y: y + rng.range(-4, 1), life: rng.range(0.4, 0.8), size: rng.int(1, 2), color: 0xffd84a, delay: rng.range(0, 0.25) });
      break;
    case 'drops': spawnBits(2, LAND_COLOR(L), { y: y + 2, vy: rng.range(-20, -5) }); break;
  }
  sfx.land(M.land, depth);
}

function drawBoard(time) {
  const f = boardScr.f;
  const now = nowS();
  const total = stackHeight(board.layers) + (board.lid ? 12 : 0);
  const want = Math.max(0, total - (PLATE_Y - 40)); // 위쪽에 소스 병이 들어올 자리
  boardCam = lerp(boardCam, want, 0.12);
  if (!boardBg) { boardBg = new Frame(BW, BH); paintWall(boardBg, 0, 0, BW, BH); paintCounter(boardBg, PLATE_Y - 8, BW, BH - PLATE_Y + 8); }
  f.c.set(boardBg.c);
  f.l.fill(0);
  f.glow(BC, PLATE_Y - 30, 70, hex('#ffb060'), 0.1, 0.8);
  f.oy = Math.round(boardCam);
  drawPlate(f, BC, PLATE_Y, 40);

  // 각 층의 자세와 기본 위치
  // 위층은 아래층이 내려앉은 뒤에만 닿는다 (빨리 연타해도 허공에 착지하지 않게)
  let prevLand = -Infinity;
  settleStack(board.layers);
  const items = board.layers.map((L) => {
    const kind = INGS[L.k].kind, M = motionOf(L, kind);
    const T = totalTime(M);
    const land = Math.max(L.at + T, prevLand + 0.05);
    prevLand = land;
    const t = now - (land - T);
    return { L, M, kind, t, pose: M.pieces ? null : layerPose(M, t), h: layerH(L) };
  });
  const base = [];
  let acc = PLATE_Y;
  for (const it of items) { base.push(acc); acc -= it.h; }
  // 착지 충격으로 아래 버거가 젤리처럼 눌림 (바닥은 고정, 위로 갈수록 더 많이 움직임)
  const dip = items.map(() => 0);
  items.forEach((it, i) => {
    const k = it.pose ? kickAt(it.M, it.pose.s) : it.L.kick || 0;
    if (!k) return;
    const hi = Math.max(1, PLATE_Y - base[i]);
    for (let j = 0; j <= i; j++) dip[j] += k * ((PLATE_Y - base[j]) / hi);
  });

  items.forEach((it, i) => {
    const { L, M, kind, pose, h } = it;
    const yb = base[i] + dip[i];
    if (M.pieces) {
      // 조각마다 따로 떨어진다
      const settledAll = L.landed && L.piecesSettled;
      const Lu = { ...L, under: i > 0 ? shiftedProfile(items[i - 1].L, 44) : null };
      if (settledAll) drawLayerG(f, Lu, BC, Math.round(yb), 44, time, 1);
      else {
        const r = drawPieces(f, (sf, ax, ay) => drawLayerG(sf, Lu, ax, ay, 44, time, 1), BC, yb, L, M, it.t);
        L.kick = r.kick;
        for (const x of r.landed) onPieceLand(L, M, x, yb - h, i);
        if (r.all) L.landed = true;
        L.piecesSettled = r.all && r.settled;
      }
      return;
    }
    if (pose.landed && !L.landed) {
      L.landed = true;
      onLand(L, M, kind, yb - h, i);
      if (L.r === 'top') shake($('.board-stage'));
    }
    // 떨어지는 동안 착지 지점에 그림자
    if (!pose.landed && !M.drizzle && i > 0) {
      const w = 6 + 16 * pose.fall, a = 0.32 * pose.fall;
      for (let x = -w; x <= w; x++) f.blend(BC + x, Math.round(yb) - 1, 0x000000, a * (1 - Math.abs(x) / (w + 1)));
    }
    const under = i > 0 ? shiftedProfile(items[i - 1].L, 44) : null;
    const Ld = M.melt ? { ...L, melt: cheeseMelt(M, pose), bend: cheeseBend(pose), under } : { ...L, under };
    const sag = pose.landed ? clamp(cheeseBend(pose), 0, 1.3) : 0; // 닿은 뒤 처짐이 탄성 있게 자리 잡음
    if (pose.settled && (pose.reveal == null || pose.reveal >= 1)) drawLayerG(f, Ld, BC, Math.round(yb), 44, time, 1);
    else drawPosed(f, (sf, ax, ay) => drawLayerG(sf, Ld, ax, ay, 44, time, sag), BC, yb, pose, pose.reveal ?? 1);
    if (M.drizzle) drawSauceBottle(f, L, M, pose, yb - h, now);
    // 뜨거운 패티에서 김
    const age = now - L.at;
    if (kind === 'patty' && (L.a + L.b) / 2 > 0.15 && (L.a + L.b) / 2 < 1.05 && age < 8 && age > 0.4 && rng.chance(0.05)) {
      bParts.spawn({ kind: K.VAPOUR, x: BC + rng.range(-18, 18), y: yb - h, vy: rng.range(-22, -12), size: rng.range(2, 3), life: 1.1, alpha: 0.2 * (1 - age / 8) });
    }
  });
  // 뚜껑 자리 표시
  if (board.lid && board.layers.length && !serving) {
    for (let x = -20; x <= 20; x += 2) f.dot(BC + x, acc - 14 - Math.round(Math.sqrt(Math.max(0, 1 - (x / 21) ** 2)) * 8), 0xffffff, 0.35);
  }
  // 빼낸 재료: 위로 들리며 사라짐
  board.leaving = board.leaving.filter((o) => now - o.at < 0.28);
  for (const o of board.leaving) {
    const p = (now - o.at) / 0.28;
    drawPosed(f, (sf, ax, ay) => drawLayer(sf, o.L, ax, ay, 44, time), BC, o.yb, { dx: 0, dy: -24 * ease.outQuart(p), sx: Math.max(0.05, 1 - p * p), sy: 1 + 0.35 * p });
  }
  bParts.update(1 / 60);
  bParts.draw(f);
  f.oy = 0;
  boardScr.present(null);
}

$('#popBtn').onclick = () => {
  if (!board.layers.length) return;
  if (serving) return;
  const L = board.layers.pop();
  board.leaving.push({ L, at: nowS(), yb: PLATE_Y - stackHeight(board.layers) });
  if (!board.layers.length) board.lid = null;
  sfx.squish();
  afterBoardChange();
};
$('#clearBtn').onclick = () => {
  if (!board.layers.length || serving) return;
  board.layers = []; board.lid = null;
  sfx.trash();
  afterBoardChange();
};
$('#serveBtn').onclick = () => serve();

// ───────── 완성 & 판정 ─────────
// 완성: 먼저 뚜껑을 덮는 모션을 보여준 뒤 판정
function serve() {
  if (!board.layers.length || serving) return;
  audioUnlock();
  serving = true;
  board.layers.push({ k: board.lid.k, r: 'top', t: board.lid.t, seed: board.lid.seed, at: nowS() });
  board.lid = null;
  afterBoardChange();
  setTimeout(finishServe, 760);
}
function finishServe() {
  const stack = board.layers.map(({ at, landed, pl, kick, piecesSettled, squirted, ...l }) => l);
  serving = false;
  const { entry, b } = classify(stack);
  const { price, notes } = salePrice(entry, b);
  let isNew = false, bonus = 0;
  if (entry) {
    const rec = S.found[entry.id];
    if (!rec) {
      isNew = true;
      bonus = price;
      S.found[entry.id] = { n: 1, best: price, at: Date.now(), stack };
      S.unseen++;
    } else {
      rec.n++;
      if (price > rec.best) { rec.best = price; rec.stack = stack; }
    }
  }
  S.coins += price + bonus;
  S.earned += price + bonus;
  S.served++;
  S.tutorial = false;
  // 목표용 기록
  if (b.n >= 1 && b.all(2)) S.flags.medium = 1;
  if (b.n >= 2) S.flags.double = 1;
  if (entry && entry.g >= 1) S.flags.unc = 1;
  const hr = new Date().getHours();
  if (hr < 5) setTimeout(() => egg('midnight'), 2500);
  save();
  board.layers = []; board.lid = null;
  afterBoardChange();
  showResult(stack, entry, price, bonus, notes, isNew);
  updateHud();
}

// ───────── 결과 연출 ─────────
let res = null;
const RW = 124;
function showResult(stack, entry, price, bonus, notes, isNew) {
  const g = entry ? entry.g : 0;
  const gc = entry ? GRADES[g].color : '#8c735e';
  const hgt = stackHeight(stack);
  const RH = Math.max(108, hgt + 44);
  res = { scr: new Screen($('#resultCanvas'), RW, RH), RH, stack, g, entry, t: 0, parts: new Particles(new Rng(7)), lights: new Lights(), gc: hex(gc), isNew };
  const m = $('#resultModal');
  m.style.setProperty('--gc', gc);
  m.querySelector('.result').style.setProperty('--gc', gc);
  $('#resNew').hidden = !isNew;
  $('#resGrade').textContent = entry ? t('res.grade', { g: gradeName(g) }) : t('res.unknown');
  $('#resGrade').className = `grade f-gs${g}`;
  $('#resGrade').style.setProperty('--gc', gc);
  $('#resName').textContent = entry ? nameOf(entry) : t('res.noName');
  $('#resSub').textContent = entry ? subOf(entry) : '';
  $('#resNo').textContent = entry ? t('res.no', { no: noStr(entry) }) : t('res.notInDex');
  $('#resDesc').textContent = entry ? descOf(entry) : t('res.noDesc');
  $('#resNotes').innerHTML = notes.map((n) => `<li>${n}</li>`).join('');
  $('#resPrice').textContent = `+${fmt(price + bonus)}`;
  $('#resBonus').textContent = bonus ? t('res.bonus', { b: fmt(bonus) }) : '';
  m.hidden = false;
  sfx.reveal(g, isNew);
  flyCoins($('#resPrice'), price + bonus, Math.min(14, 6 + g * 2), 0.8);
  // 버스트
  const cy = RH - 22 - hgt / 2;
  const P = res.parts;
  const n = 14 + g * 10;
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, TAU), sp = rng.range(40, 120 + g * 20);
    P.spawn({ kind: K.STAR, x: RW / 2 + Math.cos(a) * 6, y: cy + Math.sin(a) * 6, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, life: rng.range(0.6, 1.3), size: rng.int(1, 3), color: i % 3 ? res.gc : 0xffffff, delay: 0.08 + rng.range(0, 0.1) });
  }
  P.spawn({ kind: K.RING, x: RW / 2, y: cy, r0: 4, r1: 90, life: 0.7, color: res.gc, delay: 0.08 });
  res.lights.add(RW / 2, cy, 90, res.gc, 1.0, 0.9);
  res.lights.add(RW / 2, cy, 40, 0xffffff, 1.2, 0.3);
  if (g >= 3) {
    const cols = [0xff5a3c, 0xffc23d, 0x6fd36a, 0x4d9dff, 0xb06bff, 0xff6fb5];
    for (let i = 0; i < 40 + g * 15; i++) P.spawn({ kind: K.CONFETTI, x: rng.range(0, RW), y: rng.range(-30, -2), vx: rng.range(-20, 20), vy: rng.range(20, 60), g: 30, drag: 0.6, life: rng.range(2.5, 4), color: rng.pick(cols), spin: rng.range(4, 10), delay: rng.range(0.1, 1.2) });
  }
}
function drawResult(dt) {
  if (!res) return;
  res.t += dt;
  const { scr, RH, t, g } = res;
  const f = scr.f;
  f.clear();
  const hgt = stackHeight(res.stack);
  const cy = RH - 22 - hgt / 2;
  pixelRays(f, RW / 2, cy, 8 + g * 2, t * 0.25, g === 5 ? mix(hex('#ff4f7b'), hex('#ffd25e'), 0.5 + 0.5 * Math.sin(t * 2)) : res.gc);
  // 빛줄기
  const k = clamp(t / 0.4) * (0.55 + g * 0.08);
  let rc = res.gc;
  if (g === 5) rc = mix(hex('#ff4f7b'), hex('#ffd25e'), 0.5 + 0.5 * Math.sin(t * 2));
  f.glow(RW / 2, cy, 60, rc, 0.3 * k);
  // 접시와 버거
  const drop = t < 0.45 ? -(1 - ease.outBack(clamp(t / 0.45))) * 60 : 0;
  const bob = t > 0.45 ? Math.round(Math.sin(t * 2.2) * 1) : 0;
  drawPlate(f, RW / 2, RH - 18, 40);
  drawBurger(f, res.stack, RW / 2, RH - 18 + Math.round(drop) + bob, 44, t);
  // 히어로 프레임 섬광
  if (t > 0.42 && t < 0.56) flare(f, RW / 2, cy, 26 + g * 4, 1 - (t - 0.42) / 0.14, rc);
  // 지속 반짝임
  if (t > 0.6 && rng.chance(0.08 + g * 0.04)) {
    res.parts.spawn({ kind: K.STAR, x: RW / 2 + rng.range(-30, 30), y: cy + rng.range(-hgt / 2 - 8, hgt / 2), life: rng.range(0.5, 0.9), size: rng.int(1, 2 + Math.floor(g / 2)), color: rc });
  }
  if (g >= 4 && rng.chance(0.3)) res.parts.spawn({ kind: K.MOTE, x: rng.range(10, RW - 10), y: RH - 10, vy: rng.range(-30, -14), life: rng.range(1.5, 3), color: rng.chance(0.5) ? 0xffe08a : rc });
  res.parts.update(dt); res.lights.update(dt);
  res.parts.draw(f); res.lights.draw(f);
  scr.present(hex('#160c06'));
}
// 단계가 끊기는 픽셀 빛줄기 (디더 없이 단색 띠)
function pixelRays(f, cx, cy, n, rot, c) {
  const bg = 0x160c06;
  const tones = [mix(bg, c, 0.32), mix(bg, c, 0.2), mix(bg, c, 0.11)];
  const core = [mix(bg, c, 0.16), mix(bg, c, 0.1), mix(bg, c, 0.05)];
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      const band = d < 26 ? 0 : d < 46 ? 1 : d < 70 ? 2 : 3;
      if (band > 2) continue;
      const on = ((Math.atan2(dy, dx) - rot) / TAU * n % 1 + 1) % 1 < 0.42;
      f.px(x, y, on ? tones[band] : core[band]);
    }
}
$('#resClose').onclick = () => {
  const r = res;
  const from = $('#resultCanvas').getBoundingClientRect();
  $('#resultModal').hidden = true;
  res = null;
  if (r && r.isNew && r.entry) flyCard(r.stack, from);
  if (S.served === 1) window.scrollTo({ top: 0, behavior: 'smooth' }); // 첫 버거 뒤엔 목표 막대가 보이게
  setTimeout(checkGoals, r && r.isNew ? 900 : 200);
};

// ───────── 재료 메뉴 ─────────
let pantryCat = 'bun';
const iconCache = {};
function ingIcon(k) {
  if (!iconCache[k]) iconCache[k] = ingredientIcon(k);
  const c = document.createElement('canvas');
    c.width = iconCache[k].width; c.height = iconCache[k].height;
  c.getContext('2d').drawImage(iconCache[k], 0, 0);
  return c;
}
function setPantryCat(c) {
  pantryCat = c;
  document.querySelectorAll('#pantryTabs button').forEach((x) => { x.className = x.dataset.cat === c ? 'f-tabOn on' : 'f-dark'; });
  renderPantry();
}
function renderPantry() {
  const el = $('#pantry');
  el.innerHTML = '';
  const keys = ING_KEYS.filter((k) => INGS[k].kind === pantryCat && S.unlocked[k]);
  for (const k of keys) {
    const ing = INGS[k];
    const card = document.createElement('div');
    card.className = 'ing f-card';
    card.dataset.k = k;
    const art = document.createElement('div');
    art.className = 'art';
    art.appendChild(ingIcon(k));
    card.appendChild(art);
    const nm = document.createElement('div');
    nm.className = 'nm'; nm.textContent = ingName(k);
    card.appendChild(nm);
    if (ing.kind === 'bun' || ing.kind === 'patty') {
      const acts = document.createElement('div');
      acts.className = 'acts';
      acts.innerHTML = `<button class="f-fire" data-a="grill">${icon('flame', 1)}${t('ing.grill')}</button><button class="f-dark" data-a="raw">${ing.kind === 'bun' ? t('ing.rawBun') : t('ing.rawPatty')}</button>`;
      acts.onclick = (e) => {
        const a = e.target.closest('button')?.dataset.a;
        if (!a) return;
        audioUnlock();
        if (a === 'grill') putOnGrill(k);
        else if (ing.kind === 'bun') addBun(k, 0.03);
        else addToBoard({ k, a: 0, b: 0 });
      };
      card.appendChild(acts);
    } else {
      card.classList.add('tap');
      const add = document.createElement('div');
      add.className = 'add'; add.innerHTML = `${icon('up', 1)} ${t('ing.tap')}`;
      card.appendChild(add);
      card.onclick = () => { audioUnlock(); addToBoard({ k }); };
    }
    el.appendChild(card);
  }
  const locked = ING_KEYS.filter((k) => INGS[k].kind === pantryCat && !S.unlocked[k]).length;
  if (locked) {
    const more = document.createElement('div');
    more.className = 'ing more f-inset';
    more.innerHTML = `${icon('lock', 3)}<span>${t('ing.more', { n: locked })}</span>`;
    more.onclick = () => switchView('shop');
    el.appendChild(more);
  }
}
$('#pantryTabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  setPantryCat(b.dataset.cat);
});

// ───────── 상점 ─────────
function upgradeInfo(key) {
  const u = UPGRADES[key];
  if (key === 'slots') { const lv = S.slots - u.start; return { lv, max: u.levels.length, cost: u.levels[lv], label: t('shop.slots', { n: S.slots }) }; }
  if (key === 'heat') { const lv = S.heat; return { lv, max: u.levels.length, cost: u.levels[lv], label: `×${u.mult[lv]}` }; }
  return { lv: S.thermo ? 1 : 0, max: 1, cost: u.levels[0], label: S.thermo ? t('shop.installed') : t('shop.none') };
}
const UP_ICON = { slots: 'grate', heat: 'flame', thermo: 'thermo' };
function renderShop() {
  const ug = $('#upgrades');
  ug.innerHTML = '';
  for (const key of Object.keys(UPGRADES)) {
    const u = UPGRADES[key], info = upgradeInfo(key);
    const maxed = info.lv >= info.max;
    const card = document.createElement('div');
    card.className = 'card f-card';
    card.innerHTML = `<div class="art f-inset">${icon(UP_ICON[key], 5)}</div><div class="meta"><h4>${upName(key)}<small>${info.label} · ${t('shop.step', { lv: info.lv, max: info.max })}</small></h4><p>${upDesc(key)}</p>
      ${maxed ? `<span class="owned">${icon('check', 2)}${t('shop.max')}</span>` : `<button class="buy f-btn ${S.coins < info.cost ? 'no' : ''}">${icon('coin', 2)}${fmt(info.cost)}</button>`}</div>`;
    const btn = card.querySelector('.buy');
    if (btn) btn.onclick = () => buyUpgrade(key);
    ug.appendChild(card);
  }
  const si = $('#shopItems');
  si.innerHTML = '';
  const keys = ING_KEYS.filter((k) => !STARTER.includes(k)).sort((a, b) => INGS[a].cost - INGS[b].cost);
  for (const k of keys) {
    const ing = INGS[k], owned = !!S.unlocked[k];
    const card = document.createElement('div');
    card.className = `card f-card ${owned ? '' : 'locked'}`;
    const art = document.createElement('div');
    art.className = 'art f-inset';
    art.appendChild(ingIcon(k));
    const meta = document.createElement('div');
    meta.className = 'meta';
    const kindName = t(`cat1.${ing.kind}`);
    meta.innerHTML = `<h4>${ingName(k)}<small>${kindName}</small></h4><p>${ingDesc(k)}</p>
      ${owned ? `<span class="owned">${icon('check', 2)}${t('shop.owned')}</span>` : `<button class="buy f-btn ${S.coins < ing.cost ? 'no' : ''}">${icon('coin', 2)}${fmt(ing.cost)}</button>`}`;
    card.append(art, meta);
    const btn = meta.querySelector('.buy');
    if (btn) btn.onclick = () => buyIng(k);
    si.appendChild(card);
  }
}
function spend(cost) {
  if (S.coins < cost) { toast(t('toast.noCoins', { n: fmt(cost - S.coins) })); sfx.error(); return false; }
  S.coins -= cost;
  sfx.buy();
  return true;
}
function buyIng(k) {
  audioUnlock();
  if (!spend(INGS[k].cost)) return;
  S.unlocked[k] = 1;
  save();
  toast(t('toast.unlocked', { name: ingName(k) }));
  setTimeout(checkGoals, 400);
  renderShop(); renderPantry(); updateHud();
}
function buyUpgrade(key) {
  audioUnlock();
  const info = upgradeInfo(key);
  if (info.lv >= info.max || !spend(info.cost)) return;
  if (key === 'slots') { S.slots++; grillStatic = null; }
  if (key === 'heat') S.heat++;
  if (key === 'thermo') S.thermo = true;
  sfx.upgrade();
  save();
  toast(t('toast.upgraded', { name: upName(key) }));
  renderShop(); renderSlotUi(); updateHud();
}

// ───────── 도감 ─────────
let bookGrade = -1, bookQuery = '', onlyFound = false, bookPat = '', bookBun = '', bookPage = 0;
const PAGE = 60;
const noStr = (e) => `No.${String(e.no).padStart(5, '0')}`;
const bookIcons = new Map();
let io = null;
function hintAvailable(e) { return e.g <= 2 || e.copy || S.hints[e.id]; }
function hintCost(e) { return Math.round(e.price * 0.6); }

function renderBookHead() {
  const total = CATALOG.length;
  const found = Object.keys(S.found).filter((id) => BY_ID[id]).length;
  $('#bookBar').style.width = `${(found / total) * 100}%`;
  $('#bookSummary').textContent = t('book.summary', { n: fmt(S.served), c: fmt(S.earned) });
  $('#secretCount').textContent = t('egg.count', { n: Object.keys(S.eggs).filter((k) => EGGS.includes(k)).length, t: EGGS.length });
  $('#bookPct').textContent = t('book.pct', { f: fmt(found), t: fmt(total), p: ((found / total) * 100).toFixed(1) });
  const chips = $('#gradeChips');
  chips.innerHTML = '';
  const mk = (g, label, have, all) => {
    const c = document.createElement('button');
    c.className = `chip ${bookGrade === g ? `on ${g >= 0 ? `f-gs${g}` : 'f-tabOn'}` : 'f-chip'}`;
    if (bookGrade === g && g < 0) c.style.color = '#2a1406';
    if (g >= 0) c.style.setProperty('--gc', GRADES[g].color);
    c.innerHTML = `${g >= 0 ? '<i></i>' : ''}${label} <small>${have}/${all}</small>`;
    c.onclick = () => { bookGrade = g; bookPage = 0; renderBook(); };
    chips.appendChild(c);
  };
  mk(-1, t('book.all'), found, total);
  GRADES.forEach((gr, g) => {
    const all = CATALOG.filter((e) => e.g === g);
    mk(g, gradeName(g), all.filter((e) => S.found[e.id]).length, all.length);
  });
}
function renderBook() {
  renderBookHead();
  const grid = $('#bookGrid');
  grid.innerHTML = '';
  if (io) io.disconnect();
  io = new IntersectionObserver((ents) => {
    for (const en of ents) {
      if (!en.isIntersecting) continue;
      const el = en.target;
      io.unobserve(el);
      const e = BY_ID[el.dataset.id];
      el.querySelector('.art').appendChild(bookIcon(e));
    }
  }, { rootMargin: '200px' });
  const q = bookQuery.trim();
  const list = CATALOG.filter((e) => {
    const have = !!S.found[e.id];
    if (bookGrade >= 0 && e.g !== bookGrade) return false;
    if (onlyFound && !have) return false;
    if (bookPat === 'copy' ? !e.copy : bookPat === 'special' ? e.type !== 'special' : bookPat === 'none' ? e.type !== 'sand' : bookPat && e.pat !== bookPat) return false;
    if (bookBun && e.bun !== bookBun) return false;
    if (q && !(have && nameOf(e).toLowerCase().includes(q.toLowerCase())) && !noStr(e).includes(q)) return false;
    return true;
  });
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  bookPage = Math.min(bookPage, pages - 1);
  for (const e of list.slice(bookPage * PAGE, (bookPage + 1) * PAGE)) {
    const have = !!S.found[e.id];
    const el = document.createElement('div');
    el.className = `bk f-g${e.g} ${have ? '' : 'unk'}`;
    el.style.setProperty('--gc', GRADES[e.g].color);
    el.dataset.id = e.id;
    el.innerHTML = `<div class="art"></div><div class="no">${noStr(e)}</div><div class="nm">${have ? nameOf(e) : '???'}</div><div class="sub">${subOf(e)}</div><div class="gd">${gradeName(e.g)}</div>`;
    el.onclick = () => openDetail(e);
    grid.appendChild(el);
    io.observe(el);
  }
  if (!grid.children.length) grid.innerHTML = `<p class="hint">${t('book.empty')}</p>`;
  renderPager(pages, list.length);
}
function renderPager(pages, count) {
  document.querySelectorAll('[data-pager]').forEach((el) => {
    const nums = new Set([0, pages - 1]);
    for (let i = bookPage - 2; i <= bookPage + 2; i++) if (i >= 0 && i < pages) nums.add(i);
    const sorted = [...nums].sort((a, b) => a - b);
    let html = `<button class="f-dark" data-p="${bookPage - 1}" ${bookPage === 0 ? 'disabled' : ''}>${t('prev')}</button>`;
    sorted.forEach((n, i) => {
      if (i && n - sorted[i - 1] > 1) html += '<span>…</span>';
      html += `<button class="${n === bookPage ? 'f-tabOn on' : 'f-dark'}" data-p="${n}">${n + 1}</button>`;
    });
    html += `<button class="f-dark" data-p="${bookPage + 1}" ${bookPage >= pages - 1 ? 'disabled' : ''}>${t('next')}</button><span>${t(count === 1 ? 'kind1' : 'kinds', { n: fmt(count) })}</span>`;
    el.innerHTML = html;
  });
}
document.querySelectorAll('[data-pager]').forEach((el) => el.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b || b.disabled) return;
  bookPage = +b.dataset.p;
  renderBook();
  if (el === document.querySelectorAll('[data-pager]')[1]) document.querySelector('.rule').scrollIntoView({ block: 'start' });
}));
$('#fPat').addEventListener('change', (e) => { bookPat = e.target.value; bookPage = 0; renderBook(); });
$('#fBun').addEventListener('change', (e) => { bookBun = e.target.value; bookPage = 0; renderBook(); });
function bookIcon(e) {
  const have = !!S.found[e.id];
  const key = `${e.id}|${have}`;
  if (!bookIcons.has(key)) bookIcons.set(key, burgerCanvas(have && S.found[e.id].stack ? S.found[e.id].stack : e.rec(), 42, 44, !have));
  const src = bookIcons.get(key);
  const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}
function openDetail(e) {
  const have = S.found[e.id];
  const m = $('#detailModal');
  m.querySelector('.detail').style.setProperty('--gc', GRADES[e.g].color);
  const src = burgerCanvas(have && have.stack ? have.stack : e.rec(), 64, 64, !have, 46);
  const cv = $('#detailCanvas');
  cv.width = src.width; cv.height = src.height;
  cv.getContext('2d').drawImage(src, 0, 0);
  const info = $('#detailInfo');
  const gchip = `<span class="grade f-gs${e.g}" style="--gc:${GRADES[e.g].color}">${gradeName(e.g)}</span>`;
  let html = `<div class="row2">${gchip}<span class="kv">${noStr(e)}</span></div>`;
  if (have) {
    html += `<h3>${nameOf(e)}</h3>${subOf(e) ? `<p class="res-sub">${subOf(e)}</p>` : ''}<p class="res-desc">${descOf(e)}</p>
      <div class="kv">${t('detail.price', { p: fmt(e.price) })} · ${t('detail.best', { p: fmt(have.best) })}</div>
      <div class="kv">${t('detail.made', { n: have.n, times: have.n === 1 ? 'time' : 'times', d: new Date(have.at).toLocaleDateString(numLocale()) })}</div>
      <div class="hintbox f-inset"><b>${icon('book', 1)}${t('recipe')}</b>${e.copy ? buildOf(e) : hintOf(e)}</div>`;
  } else {
    html += `<h3>???</h3>${subOf(e) ? `<p class="res-sub">${subOf(e)}</p>` : ''}<div class="kv">${t('detail.price', { p: fmt(e.price) })}</div>`;
    if (hintAvailable(e)) html += `<div class="hintbox f-inset"><b>${icon('star', 1)}${t('hint')}</b>${hintOf(e)}</div>`;
    else html += `<div class="hintbox f-inset"><b>${icon('lock', 1)}${t('hint.locked')}</b>${t('hint.lockedText', { g: gradeName(e.g) })}<br><button class="buy f-btn ${S.coins < hintCost(e) ? 'no' : ''}" id="buyHint">${icon('coin', 2)}${t('hint.buy', { c: fmt(hintCost(e)) })}</button></div>`;
  }
  info.innerHTML = html;
  const hb = $('#buyHint');
  if (hb) hb.onclick = () => { audioUnlock(); if (!spend(hintCost(e))) return; S.hints[e.id] = 1; save(); updateHud(); openDetail(e); };
  m.hidden = false;
}
$('#detailClose').onclick = () => { $('#detailModal').hidden = true; };
$('#detailModal').addEventListener('click', (e) => { if (e.target.id === 'detailModal') $('#detailModal').hidden = true; });
$('#bookSearch').addEventListener('input', (e) => { bookQuery = e.target.value; bookPage = 0; renderBook(); });
$('#onlyFound').addEventListener('change', (e) => { onlyFound = e.target.checked; bookPage = 0; renderBook(); });

// ───────── 뷰 전환 / HUD ─────────
let view = 'kitchen';
function switchView(v) {
  view = v;
  document.querySelectorAll('.tab').forEach((t) => { const on = t.dataset.view === v; t.classList.toggle('active', on); t.classList.toggle('f-tabOn', on); t.classList.toggle('f-dark', !on); });
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('active', s.id === `view-${v}`));
  if (v === 'shop') renderShop();
  if (v === 'book') { S.unseen = 0; save(); renderBook(); }
  if (v === 'kitchen') { renderPantry(); setTimeout(checkGoals, 300); }
  updateHud();
  window.scrollTo({ top: 0 });
}
document.querySelectorAll('.tab').forEach((t) => (t.onclick = () => { audioUnlock(); t.dataset.view === 'book' ? sfx.book() : sfx.tap(); switchView(t.dataset.view); }));

let shownCoins = S.coins, coinHold = 0;
function updateHud() {
  const pill = $('.counter');
  const shown = S.coins - coinHold;
  if (shown > shownCoins) { pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); }
  shownCoins = shown;
  $('#coins').textContent = fmt(shown);
  $('#found').textContent = Object.keys(S.found).filter((id) => BY_ID[id]).length;
  $('#total').textContent = fmt(CATALOG.length);
  const bb = $('#bookBadge');
  bb.hidden = !S.unseen; bb.textContent = S.unseen;
}

$('#soundBtn').onclick = () => {
  S.sound = !S.sound;
  setEnabled(S.sound);
  $('#soundBtn').innerHTML = icon(S.sound ? 'sound' : 'mute', 2);
  if (S.sound) { audioUnlock(); sfx.tap(); }
  save();
};
setEnabled(S.sound);
$('#soundBtn').innerHTML = icon(S.sound ? 'sound' : 'mute', 2);
setMusic(S.music);
$('#musicBtn').innerHTML = icon(S.music ? 'music' : 'musicoff', 2);
$('#musicBtn').onclick = () => {
  S.music = !S.music;
  audioUnlock();
  setMusic(S.music);
  $('#musicBtn').innerHTML = icon(S.music ? 'music' : 'musicoff', 2);
  save();
};
// 첫 클릭/터치에서 오디오 시작 (브라우저 자동재생 정책)
const firstGesture = () => { audioUnlock(); window.removeEventListener('pointerdown', firstGesture); window.removeEventListener('keydown', firstGesture); };
window.addEventListener('pointerdown', firstGesture);
window.addEventListener('keydown', firstGesture);

// 로고 (작은 버거)
(function logo() {
  const src = burgerCanvas(recipe('lettuce beef:m cheddar tomato'), 36, 36, false, 30);
  const c = $('#logo');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  setFavicon(src);
})();

// ───────── 루프 ─────────
let last = performance.now(), time = 0, uiTick = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now; time += dt;
  updateGrill(dt, time);
  if (view === 'kitchen') {
    drawGrill(time);
    drawBoard(time);
    uiTick += dt;
    if (uiTick > 0.1) { uiTick = 0; refreshSlotUi(); }
  }
  drawResult(dt);
  if (titleOpen) drawTitle(dt);
  updateCoach();
  requestAnimationFrame(loop);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('#detailModal').hidden = true; if (!$('#resultModal').hidden) $('#resClose').click(); }
});

// ───────── 연출: 흔들림, 날아가는 코인과 카드 ─────────
function shake(el) {
  if (!el) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}
const modalOpen = () => !$('#resultModal').hidden || !$('#detailModal').hidden;
function centerOf(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, ok: r.width > 0 && r.height > 0 };
}
// 코인 아이콘이 from에서 위쪽 코인 칸으로 날아가고, 도착할 때마다 숫자가 올라간다
function flyCoins(fromEl, amount, n = 8, delay = 0) {
  if (amount <= 0) return;
  coinHold += amount;
  updateHud();
  const start = () => {
    const a = fromEl && centerOf(fromEl), b = centerOf($('#coins'));
    if (!a || !a.ok || !b.ok) { coinHold -= amount; updateHud(); return; }
    let left = amount;
    for (let i = 0; i < n; i++) {
      const part = i === n - 1 ? left : Math.floor(amount / n);
      left -= part;
      const el = document.createElement('i');
      el.className = 'ico i-coin';
      el.style.setProperty('--s', 3);
      $('#flyLayer').appendChild(el);
      const sx = a.x + rng.range(-24, 24) - 13, sy = a.y + rng.range(-10, 10) - 13;
      const dx = b.x - 13 - sx, dy = b.y - 13 - sy;
      const anim = el.animate([
        { transform: `translate(${sx}px, ${sy}px) scale(0.6)` },
        { transform: `translate(${sx + rng.range(-30, 30)}px, ${sy - rng.range(30, 70)}px) scale(1.2)`, offset: 0.3 },
        { transform: `translate(${sx + dx}px, ${sy + dy}px) scale(0.7)` },
      ], { duration: 560 + i * 25, delay: i * 55, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'backwards' });
      anim.onfinish = () => {
        el.remove();
        coinHold -= part;
        updateHud();
        if (i % 2 === 0 || i === n - 1) sfx.coin();
      };
    }
  };
  setTimeout(start, delay * 1000);
}
// 새로 발견한 버거 카드가 도감 탭으로 날아가 꽂힌다
function flyCard(stack, fromRect) {
  const tab = document.querySelector('.tab[data-view=book]');
  const b = centerOf(tab);
  if (!b.ok) return;
  const src = burgerCanvas(stack, 42, 44, false);
  const c = document.createElement('canvas');
  c.className = 'fly-card';
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  $('#flyLayer').appendChild(c);
  const sx = fromRect.left + fromRect.width / 2 - 42, sy = fromRect.top + fromRect.height / 2 - 44;
  const ex = b.x - 42, ey = b.y - 44;
  const anim = c.animate([
    { transform: `translate(${sx}px, ${sy}px) scale(1.6)` },
    { transform: `translate(${(sx + ex) / 2}px, ${Math.min(sy, ey) - 80}px) scale(1.1) rotate(-12deg)`, offset: 0.45 },
    { transform: `translate(${ex}px, ${ey}px) scale(0.25) rotate(8deg)` },
  ], { duration: 820, easing: 'cubic-bezier(.4,0,.6,1)' });
  anim.onfinish = () => {
    c.remove();
    tab.classList.remove('bump'); void tab.offsetWidth; tab.classList.add('bump');
    sfx.book();
    updateHud();
  };
}

// ───────── 초반 목표 ─────────
const foundCount = () => Object.keys(S.found).filter((id) => BY_ID[id]).length;
const GOALS = [
  { id: 'first', need: 1, cur: () => S.served, reward: 150 },
  { id: 'unlock', need: 1, cur: () => Object.keys(S.unlocked).length - STARTER.length, reward: 60 },
  { id: 'dex3', need: 3, cur: foundCount, reward: 120 },
  { id: 'medium', need: 1, cur: () => (S.flags.medium ? 1 : 0), reward: 120 },
  { id: 'double', need: 1, cur: () => (S.flags.double ? 1 : 0), reward: 150 },
  { id: 'unc', need: 1, cur: () => (S.flags.unc ? 1 : 0), reward: 200 },
  { id: 'dex10', need: 10, cur: foundCount, reward: 400 },
];
let goalBusy = false;
function renderGoal() {
  const bar = $('#goalBar');
  const G = GOALS[S.goal];
  if (!G) { bar.hidden = true; return; }
  bar.hidden = false;
  const cur = Math.min(G.need, Math.max(0, G.cur()));
  $('#goalNum').textContent = `${S.goal + 1}/${GOALS.length}`;
  $('#goalText').textContent = t(`goal.${G.id}`);
  $('#goalProg').textContent = `${cur} / ${G.need}`;
  $('#goalBar2').style.width = `${(cur / G.need) * 100}%`;
  $('#goalCoins').textContent = `+${fmt(G.reward)}`;
}
function checkGoals() {
  renderGoal();
  const G = GOALS[S.goal];
  if (!G || goalBusy || modalOpen() || titleOpen) return;
  if (G.cur() < G.need) return;
  goalBusy = true;
  const bar = $('#goalBar');
  bar.classList.remove('done'); void bar.offsetWidth; bar.classList.add('done');
  sfx.reveal(1, false);
  S.coins += G.reward;
  S.earned += G.reward;
  S.goal++;
  save();
  flyCoins($('#goalReward'), G.reward, 8, 0.25);
  toast(t('toast.goal', { c: fmt(G.reward) }));
  setTimeout(() => {
    goalBusy = false;
    renderGoal();
    if (!GOALS[S.goal]) toast(t('toast.goalsDone'), 3200);
    checkGoals(); // 이미 달성한 다음 목표가 있으면 이어서
  }, 1400);
}

// ───────── 첫 버거 안내 ─────────
let coachTarget = null, coachKey = '';
const slotEl = (i, act) => document.querySelector(act ? `#slotUi .slot.foot[data-i="${i}"] [data-act=${act}]` : `#slotUi .slot.foot[data-i="${i}"]`);
function coachStep() {
  if (!S.tutorial || titleOpen || view !== 'kitchen' || modalOpen() || serving) return null;
  const find = (kind) => grill.slice(0, S.slots).findIndex((g) => g && g.kind === kind);
  const bunI = find('bun'), patI = find('patty');
  const L = board.layers;
  const hasPatty = L.some((l) => INGS[l.k].kind === 'patty');
  const hasTop = L.some((l) => ['top', 'sauce'].includes(INGS[l.k].kind));
  const bunK = Object.keys(S.unlocked).find((k) => INGS[k].kind === 'bun') || 'sesame';
  const patK = Object.keys(S.unlocked).find((k) => INGS[k].kind === 'patty') || 'beef';
  const pantryBtn = (k, cat) => ({ cat, sel: `#pantry .ing[data-k="${k}"] [data-a=grill]`, key: `p-${k}` });
  if (!L.length) {
    if (bunI < 0) return { ...pantryBtn(bunK, 'bun'), text: t('tut.bun') };
    if (patI < 0 && !hasPatty) return { ...pantryBtn(patK, 'patty'), text: t('tut.patty') };
    const it = grill[bunI];
    if (it.t >= 0.3) return { el: slotEl(bunI, 'up'), key: `bu${bunI}`, text: t('tut.bunUp') };
    return { el: slotEl(bunI), key: `bt${bunI}`, text: t('tut.toasting'), progress: it.t / 0.3 };
  }
  if (!hasPatty) {
    if (patI < 0) return { ...pantryBtn(patK, 'patty'), text: t('tut.patty') };
    const it = grill[patI];
    if (it.flipT >= 0) return null;
    if (!it.flips) {
      if (it.a >= 0.47) return { el: slotEl(patI, 'flip'), key: `pf${patI}`, text: t('tut.flip'), urgent: true };
      return { el: slotEl(patI), key: `pw${patI}`, text: t('tut.wait1'), progress: it.a / 0.47 };
    }
    const avg = (it.a + it.b) / 2;
    if (avg >= 0.4) return { el: slotEl(patI, 'up'), key: `pu${patI}`, text: t('tut.pattyUp') };
    return { el: slotEl(patI), key: `pw2${patI}`, text: t('tut.wait2'), progress: clamp((avg - 0.23) / 0.17) };
  }
  if (!hasTop) {
    const k = ['lettuce', 'tomato', 'cheddar'].find((x) => S.unlocked[x]) || 'lettuce';
    return { cat: 'top', sel: `#pantry .ing[data-k="${k}"]`, key: `t-${k}`, text: t('tut.topping') };
  }
  return { sel: '#serveBtn', key: 'serve', text: t('tut.serve') };
}
function updateCoach() {
  const st = coachStep();
  const coach = $('#coach'), arrow = $('#coachArrow');
  let el = st && (st.el || (st.sel && document.querySelector(st.sel)));
  // 단계가 바뀌는 순간에만 재료 탭을 맞춰 준다 (안내 중에도 다른 탭을 자유롭게 볼 수 있게)
  if (st && st.cat && st.key !== coachKey && pantryCat !== st.cat) { setPantryCat(st.cat); el = document.querySelector(st.sel); }
  if (coachTarget && coachTarget !== el) coachTarget.classList.remove('tut-target');
  if (!st || !el) { coach.hidden = true; arrow.hidden = true; coachTarget = null; return; }
  const isBtn = el.tagName === 'BUTTON' || el.classList.contains('ing');
  if (isBtn) el.classList.add('tut-target');
  coachTarget = isBtn ? el : null;
  if (st.key !== coachKey) {
    coachKey = st.key;
    $('#coachText').innerHTML = st.text;
    const r0 = el.getBoundingClientRect();
    if (r0.bottom < 60 || r0.top > innerHeight - 40) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  $('#coachBarWrap').hidden = st.progress == null;
  if (st.progress != null) $('#coachBar').style.width = `${clamp(st.progress) * 100}%`;
  coach.classList.toggle('urgent', !!st.urgent);
  coach.hidden = false; arrow.hidden = false;
  const r = el.getBoundingClientRect();
  const cw = coach.offsetWidth, ch = coach.offsetHeight;
  const cx = r.left + r.width / 2;
  const above = r.top - ch - 44 > 64;
  const top = above ? r.top - ch - 40 : r.bottom + 40;
  coach.style.left = `${clamp(cx - cw / 2, 8, innerWidth - cw - 8)}px`;
  coach.style.top = `${top}px`;
  arrow.classList.toggle('up', !above);
  arrow.style.left = `${cx}px`;
  arrow.style.top = `${above ? r.top - 34 : r.bottom + 4}px`;
}

// ───────── 타이틀 화면 ─────────
let titleOpen = true, titleT = 0, titleShown = false;
const TW = 128, TH = 112, TPLATE = 98;
const titleScr = new Screen($('#titleCanvas'), TW, TH);
const tParts = new Particles(new Rng(3));
const TITLE_STACK = settleStack([
  { k: 'sesame', r: 'bot', t: 0.35 }, { k: 'beef', a: 0.47, b: 0.47 }, { k: 'cheddar' },
  { k: 'tomato' }, { k: 'lettuce' }, { k: 'sesame', r: 'top', t: 0.4 },
].map((L, i) => ({ ...L, seed: 40 + i * 13, at: 0.35 + i * 0.38 + (i === 5 ? 0.25 : 0) })));
function drawTitle(dt) {
  titleT += dt;
  const f = titleScr.f;
  f.clear();
  const lidL = TITLE_STACK[5];
  const lidT = lidL.at + motionOf(lidL, 'bun').T;
  if (titleT > lidT) pixelRays(f, TW / 2, TPLATE - 26, 10, (titleT - lidT) * 0.3, hex('#ffb02e'));
  drawPlate(f, TW / 2, TPLATE, 42);
  let acc = TPLATE, dip = 0;
  // 착지 충격
  TITLE_STACK.forEach((L) => {
    const M = motionOf(L, INGS[L.k].kind);
    const p = M.pieces ? null : layerPose(M, titleT - L.at);
    if (p) dip += kickAt(M, p.s) * 0.5;
  });
  TITLE_STACK.forEach((L, i) => {
    const kind = INGS[L.k].kind, M = motionOf(L, kind), tt = titleT - L.at;
    const h = layerH(L);
    const yb = acc + dip * (i / TITLE_STACK.length);
    acc -= h;
    if (tt < 0) return;
    const tu = i > 0 ? shiftedProfile(TITLE_STACK[i - 1], 46) : null;
    if (M.pieces) drawPieces(f, (sf, ax, ay) => drawLayerG(sf, { ...L, under: tu }, ax, ay, 46, titleT, 1), TW / 2, yb, L, M, tt);
    else {
      const pose = layerPose(M, tt);
      const Ld = M.melt ? { ...L, melt: cheeseMelt(M, pose), bend: cheeseBend(pose), under: tu } : { ...L, under: tu };
      const sag = pose.landed ? clamp(cheeseBend(pose), 0, 1.3) : 0;
      if (pose.settled) drawLayerG(f, Ld, TW / 2, Math.round(yb), 46, titleT, 1);
      else drawPosed(f, (sf, ax, ay) => drawLayerG(sf, Ld, ax, ay, 46, titleT, sag), TW / 2, yb, pose);
    }
  });
  if (!titleShown && titleT > lidT) {
    titleShown = true;
    const cy = TPLATE - 26;
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * TAU, sp = rng.range(50, 130);
      tParts.spawn({ kind: K.STAR, x: TW / 2, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 3, life: rng.range(0.6, 1.2), size: rng.int(1, 3), color: i % 3 ? 0xffc23a : 0xffffff });
    }
    tParts.spawn({ kind: K.RING, x: TW / 2, y: cy, r0: 4, r1: 80, life: 0.6, color: 0xffd25e });
    $('#titleLogo').classList.add('show'); $('#titleSub').classList.add('show'); $('#titleStart').classList.add('show');
  }
  if (titleT > lidT && titleT < lidT + 0.14) flare(f, TW / 2, TPLATE - 26, 30, 1 - (titleT - lidT) / 0.14, 0xffd25e);
  if (titleT > lidT + 0.5 && rng.chance(0.06)) tParts.spawn({ kind: K.STAR, x: TW / 2 + rng.range(-30, 30), y: TPLATE - rng.range(8, 44), life: 0.7, size: rng.int(1, 2), color: 0xffe08a });
  tParts.update(dt);
  tParts.draw(f);
  titleScr.present(hex('#160c06'));
}
function closeTitle() {
  if (!titleOpen) return;
  audioUnlock();
  sfx.tap();
  titleOpen = false;
  const el = $('#titleScreen');
  el.classList.add('out');
  setTimeout(() => { el.hidden = true; }, 400);
  setTimeout(checkGoals, 600);
}
$('#titleScreen').addEventListener('click', closeTitle);
document.addEventListener('keydown', (e) => { if (titleOpen && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { e.preventDefault(); closeTitle(); } });

// ───────── 이스터에그 ─────────
const EGGS = ['konami', 'fine', 'juggle', 'plate', 'moo', 'upside', 'midnight', 'lang'];
function egg(id) {
  const first = !S.eggs[id];
  toast(t(`egg.${id}`), 3200);
  if (!first) return;
  S.eggs[id] = 1;
  S.coins += 77; S.earned += 77;
  save();
  const n = Object.keys(S.eggs).filter((k) => EGGS.includes(k)).length;
  setTimeout(() => {
    sfx.reveal(3, true);
    toast(t('egg.found', { n, t: EGGS.length }), 3200);
    const c = document.createElement('div');
    c.style.cssText = 'position:fixed;left:50%;top:50%;width:1px;height:1px';
    document.body.appendChild(c);
    flyCoins(c, 77, 7, 0);
    setTimeout(() => c.remove(), 2000);
  }, 700);
}
// 그릴 위 패티가 완전히 숯이 되면 불길이 치솟는다
function fireBurst(x, y) {
  for (let i = 0; i < 40; i++) gParts.spawn({ kind: K.EMBER, x: x + rng.range(-14, 14), y: y + rng.range(-4, 4), vx: rng.range(-30, 30), vy: rng.range(-130, -50), life: rng.range(0.8, 1.8) });
  for (let i = 0; i < 18; i++) gParts.spawn({ kind: K.SMOKE, x: x + rng.range(-12, 12), y: y - 4, vx: rng.range(-10, 10), vy: rng.range(-45, -20), size: rng.range(3, 6), life: rng.range(2, 3.2), dark: 1, alpha: 0.5, delay: rng.range(0, 0.4) });
  gLights.add(x, y - 10, 70, hex('#ff6a1c'), 1.4, 1.2, 0.8);
  shake($('.grill-stage'));
}
// 버거 비 (코나미 커맨드)
function burgerRain() {
  const pool = CATALOG.filter((e) => e.type !== 'sand');
  for (let i = 0; i < 36; i++) {
    const e = pool[Math.floor(Math.random() * pool.length)];
    const src = burgerCanvas(e.rec(), 42, 44, false);
    const c = document.createElement('canvas');
    c.className = 'rain-burger';
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    $('#flyLayer').appendChild(c);
    const x = Math.random() * (innerWidth - 40) - 16, rot = (Math.random() - 0.5) * 720;
    const a = c.animate([
      { transform: `translate(${x}px, -120px) rotate(0deg)` },
      { transform: `translate(${x + (Math.random() - 0.5) * 120}px, ${innerHeight + 40}px) rotate(${rot}deg)` },
    ], { duration: 1600 + Math.random() * 1600, delay: Math.random() * 1800, easing: 'cubic-bezier(.45,0,.9,.6)', fill: 'backwards' });
    a.onfinish = () => c.remove();
  }
  sfx.reveal(5, false);
}
// 키보드: 코나미 커맨드, 'moo'
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let keyHist = [];
document.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
  keyHist = keyHist.concat(e.key.length === 1 ? e.key.toLowerCase() : e.key).slice(-10);
  if (KONAMI.every((k, i) => keyHist[i] === k)) { keyHist = []; burgerRain(); egg('konami'); }
  if (keyHist.slice(-3).join('') === 'moo') { keyHist = []; sfx.land('grease'); egg('moo'); }
});
// 빈 접시를 7번 연타
let plateClicks = [];
$('#board').addEventListener('click', () => {
  if (board.layers.length || serving) return;
  const n = nowS();
  plateClicks = plateClicks.filter((x) => n - x < 3).concat(n);
  sfx.land('bits');
  if (plateClicks.length >= 7) {
    plateClicks = [];
    for (let i = 0; i < 12; i++) bParts.spawn({ kind: K.STAR, x: BC + rng.range(-34, 34), y: PLATE_Y + rng.range(-4, 3), life: rng.range(0.5, 1), size: rng.int(1, 3), color: 0xffffff, delay: rng.range(0, 0.5) });
    egg('plate');
  }
});
// 로고 버거를 10번 누르면 뒤집힌다
let logoClicks = [];
$('#logo').addEventListener('click', () => {
  const n = nowS();
  logoClicks = logoClicks.filter((x) => n - x < 4).concat(n);
  sfx.tap();
  if (logoClicks.length >= 10) { logoClicks = []; $('#logo').classList.toggle('flipped'); egg('upside'); }
});

// ───────── 언어 ─────────
function applyLang() {
  document.documentElement.lang = getLang();
  document.title = t('title');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-ing]').forEach((el) => { el.textContent = ingName(el.dataset.ing); });
  $('#langBtn').textContent = getLang() === 'ko' ? 'EN' : 'KO';
  renderPantry(); renderSlotUi(); afterBoardChange(); updateHud(); renderGoal();
  if (view === 'shop') renderShop();
  if (view === 'book') renderBook();
}
let langClicks = [];
$('#langBtn').onclick = () => {
  audioUnlock(); sfx.tap(); setLang(getLang() === 'ko' ? 'en' : 'ko'); applyLang();
  const n = nowS();
  langClicks = langClicks.filter((x) => n - x < 5).concat(n);
  if (langClicks.length >= 6) { langClicks = []; egg('lang'); }
};

applyLang();
requestAnimationFrame(loop);

// 디버그용 (콘솔에서 확인)
window.__burger = { S, CATALOG, classify, grill, board, putOnGrill, slotAction, addBun, addToBoard, serve };
