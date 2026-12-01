// 파티클 / 빛 / 반짝임. 전부 직접 만든 효과 (pixelfx의 '선과 빛, 반투명 볼륨, 진짜 움직임' 기준).
import { clamp, lerp, mix, hex, TAU, shade } from './engine.js';

export const K = { SPARK: 1, SMOKE: 2, VAPOUR: 3, EMBER: 4, STAR: 5, CONFETTI: 6, CRUMB: 7, RING: 8, MOTE: 9 };

const SMOKE_LIGHT = hex('#8d8a88'), SMOKE_DARK = hex('#2b2523');
const EMBER_RAMP = [hex('#fff4b8'), hex('#ffc14a'), hex('#ff7a24'), hex('#b8300e'), hex('#5a1608')];

export class Particles {
  constructor(rng) { this.r = rng; this.list = []; }
  spawn(o) {
    const p = Object.assign({ t: 0, life: 1, vx: 0, vy: 0, g: 0, drag: 0, size: 1, delay: 0, floor: null, bounce: 0.35, ph: this.r.next() * TAU, spin: 0 }, o);
    this.list.push(p);
    return p;
  }
  get count() { return this.list.length; }
  update(dt) {
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.t += dt;
      if (p.t >= p.life) { L.splice(i, 1); continue; }
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vy *= dr;
      p.vy += p.g * dt;
      if (p.kind === K.SMOKE || p.kind === K.VAPOUR) p.vx += Math.sin(p.t * 3 + p.ph) * 6 * dt;
      if (p.kind === K.EMBER || p.kind === K.MOTE) p.vx += Math.sin(p.t * 7 + p.ph) * 30 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.floor != null && p.y > p.floor) {
        p.y = p.floor;
        if (Math.abs(p.vy) > 15) { p.vy *= -p.bounce; p.vx *= 0.6; } else { p.vy = 0; p.vx *= 0.8; }
      }
    }
  }
  draw(f, layer) {
    for (const p of this.list) {
      if (p.delay > 0) continue;
      if (layer && (p.layer || 'front') !== layer) continue;
      const u = p.t / p.life;
      switch (p.kind) {
        case K.SPARK: {
          const tl = p.tail ?? 0.03;
          const tx = p.x - p.vx * tl, ty = p.y - p.vy * tl;
          const a = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
          f.line(tx, ty, p.x, p.y, (s) => (s > 0.6 ? p.color : p.color2 ?? shade(p.color, 0.6)), (s) => a * (0.4 + 0.6 * s));
          f.dot(p.x, p.y, p.color, a);
          f.light(p.x, p.y, p.color, 0.6 * a);
          if (p.lit !== false) f.glow(p.x, p.y, 4, p.color, 0.12 * a);
          break;
        }
        case K.SMOKE: {
          const fin = clamp(p.t / 0.2);
          const r = p.size * (0.5 + 1.6 * Math.sqrt(u));
          const a = (p.alpha ?? 0.45) * fin * Math.pow(1 - u, 1.3);
          const base = p.color ?? mix(SMOKE_LIGHT, SMOKE_DARK, p.dark ?? 0);
          f.disc(p.x, p.y, r, shade(base, 0.8), a);
          f.disc(p.x - r * 0.25, p.y - r * 0.3, r * 0.65, shade(base, 1.18), a * 0.75); // 위쪽 밝은 캡
          break;
        }
        case K.VAPOUR: {
          const r = p.size * (0.6 + 1.2 * u);
          const a = (p.alpha ?? 0.28) * clamp(p.t / 0.1) * (1 - u);
          f.disc(p.x, p.y, r, p.color ?? 0xf4f1ea, a);
          break;
        }
        case K.EMBER: {
          const c = EMBER_RAMP[Math.min(EMBER_RAMP.length - 1, Math.floor(u * EMBER_RAMP.length))];
          const a = u > 0.75 ? 1 - (u - 0.75) / 0.25 : 1;
          f.dot(p.x, p.y, c, a);
          f.light(p.x, p.y, c, 0.5 * a);
          f.glow(p.x, p.y, 3, c, 0.1 * a);
          break;
        }
        case K.STAR: {
          const s = Math.sin(u * Math.PI);
          const arm = Math.round(p.size * s);
          const c = p.color ?? 0xffffff;
          f.px(p.x, p.y, 0xffffff);
          for (let k = 1; k <= arm; k++) {
            const a = 1 - k / (arm + 1);
            f.dot(p.x + k, p.y, c, a); f.dot(p.x - k, p.y, c, a);
            f.dot(p.x, p.y + k, c, a); f.dot(p.x, p.y - k, c, a);
          }
          f.light(p.x, p.y, c, 0.8 * s);
          f.glow(p.x, p.y, 3 + arm * 2, c, 0.18 * s);
          break;
        }
        case K.CONFETTI: {
          const w = Math.abs(Math.cos(p.t * p.spin + p.ph));
          const a = u > 0.8 ? 1 - (u - 0.8) / 0.2 : 1;
          const c = w > 0.5 ? p.color : shade(p.color, 0.65);
          f.dot(p.x, p.y, c, a);
          if (w > 0.4) f.dot(p.x + 1, p.y, c, a);
          if (w < 0.6) f.dot(p.x, p.y + 1, c, a);
          break;
        }
        case K.CRUMB: {
          const a = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1;
          f.dot(p.x, p.y, p.color, a);
          break;
        }
        case K.RING: {
          const r = lerp(p.r0 ?? 2, p.r1 ?? 30, Math.pow(u, 0.5));
          const a = (1 - u);
          const sy = p.sy ?? 1;
          const n = Math.ceil(r * 6);
          for (let i = 0; i < n; i++) {
            const g = (i / n) * TAU;
            const x = p.x + Math.cos(g) * r, y = p.y + Math.sin(g) * r * sy;
            f.dot(x, y, p.color, a);
            f.light(x, y, p.color, 0.25 * a);
          }
          break;
        }
        case K.MOTE: {
          const a = Math.sin(u * Math.PI);
          f.dot(p.x, p.y, p.color, a);
          f.light(p.x, p.y, p.color, 0.35 * a);
          break;
        }
      }
    }
  }
}

// 순간 번쩍이고 사라지는 빛 (k는 수명의 제곱으로 감소)
export class Lights {
  constructor() { this.list = []; }
  add(x, y, r, c, k, life, sy = 1) { this.list.push({ x, y, r, c, k, life, t: 0, sy }); }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const l = this.list[i];
      l.t += dt;
      if (l.t >= l.life) this.list.splice(i, 1);
    }
  }
  draw(f) {
    for (const l of this.list) {
      const u = 1 - l.t / l.life;
      f.glow(l.x, l.y, l.r, l.c, l.k * u * u, l.sy);
    }
  }
}

// 8방향 섬광
export function flare(f, x, y, L, k, c = 0xffffff) {
  if (k <= 0) return;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  dirs.forEach(([dx, dy], i) => {
    const len = i < 4 ? L : L * 0.55;
    for (let s = 0; s <= len; s++) {
      const a = (1 - s / (len + 1)) * k;
      f.dot(x + dx * s, y + dy * s, s < 2 ? 0xffffff : c, a);
      f.light(x + dx * s, y + dy * s, c, a * 0.4);
    }
  });
  f.glow(x, y, L * 1.2, c, 0.5 * k);
}

// 별 반짝임 하나
export function sparkle(f, x, y, arm, c = 0xffffff, k = 1) {
  f.px(x, y, 0xffffff);
  for (let i = 1; i <= arm; i++) {
    const a = (1 - i / (arm + 1)) * k;
    f.dot(x + i, y, c, a); f.dot(x - i, y, c, a); f.dot(x, y + i, c, a); f.dot(x, y - i, c, a);
  }
  f.light(x, y, c, 0.7 * k);
  f.glow(x, y, arm * 2 + 2, c, 0.15 * k);
}

// 회전하는 빛줄기 (결과 화면 배경)
export function rays(f, cx, cy, n, rot, c, k, rmax) {
  const c2 = shade(c, 0.55);
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const d = Math.hypot(dx, dy);
      if (d > rmax || d < 3) continue;
      const g = Math.atan2(dy, dx);
      const s = Math.cos(n * (g - rot));
      if (s < 0.55) continue;
      const fall = 1 - d / rmax;
      const a = fall * k * (s > 0.85 ? 1 : 0.6);
      f.dot(x, y, s > 0.85 ? c : c2, a * 0.9);
      f.light(x, y, c, a * 0.12);
    }
}
