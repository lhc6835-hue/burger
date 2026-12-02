// 효과음과 배경음악: 외부 CC0 녹음 파일을 재생한다 (출처는 CREDITS.md).
const SFX = ['fire_loop', 'squirt1', 'squirt2', 'squirt3', 'splt1', 'splt2', 'pop', 'flip', 'coin1', 'coin2', 'unlock', 'book', 'locked', 'trash', 'stove', 'sizzle_loop', 'sizzle_hit',
  'chop1', 'chop2', 'chop3', 'plate1', 'plate2', 'jingle0', 'jingle1', 'jingle2', 'jingle3', 'jingle4', 'jingle5'];

let ctx = null, master = null, loopGain = null, loopSrc = null, fireGain = null, fireSrc = null;
let sfxOn = true, musicOn = true;
const buf = {};
let bgm = null;

function decode(ab) {
  return new Promise((res, rej) => {
    const p = ctx.decodeAudioData(ab, res, rej);
    if (p && p.then) p.then(res, rej);
  });
}

function init() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = sfxOn ? 0.9 : 0;
  master.connect(ctx.destination);
  loopGain = ctx.createGain();
  loopGain.gain.value = 0;
  loopGain.connect(master);
  fireGain = ctx.createGain();
  fireGain.gain.value = 0;
  fireGain.connect(master);
  for (const n of SFX) {
    fetch(`audio/${n}.mp3`).then((r) => r.arrayBuffer()).then(decode).then((b) => {
      buf[n] = b;
      if (n === 'sizzle_loop') startLoop();
      if (n === 'fire_loop') { fireSrc = ctx.createBufferSource(); fireSrc.buffer = b; fireSrc.loop = true; fireSrc.connect(fireGain); fireSrc.start(); }
    }).catch(() => {});
  }
  return true;
}

function startLoop() {
  if (loopSrc || !buf.sizzle_loop) return;
  loopSrc = ctx.createBufferSource();
  loopSrc.buffer = buf.sizzle_loop;
  loopSrc.loop = true;
  loopSrc.connect(loopGain);
  loopSrc.start();
}

function play(name, { vol = 1, rate = 1, delay = 0 } = {}) {
  if (!ctx || !sfxOn || !buf[name]) return;
  const s = ctx.createBufferSource();
  s.buffer = buf[name];
  s.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.value = vol;
  s.connect(g).connect(master);
  s.start(ctx.currentTime + delay);
}
const pick = (...names) => names[Math.floor(Math.random() * names.length)];
const jitter = (a = 0.06) => 1 + (Math.random() * 2 - 1) * a;

// ── 배경음악 ──
function ensureBgm() {
  if (bgm) return;
  bgm = new Audio('audio/bgm.mp3');
  bgm.loop = true;
  bgm.volume = 0.32;
  bgm.preload = 'auto';
}
function syncBgm() {
  if (!musicOn || document.hidden) { if (bgm) bgm.pause(); return; }
  ensureBgm();
  bgm.play().catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (bgm || musicOn) syncBgm();
  if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
});

// 첫 사용자 입력에서 호출 (브라우저 자동재생 정책)
export function unlock() {
  if (!init()) return;
  if (ctx.state === 'suspended') ctx.resume();
  syncBgm();
}
export function setEnabled(v) { sfxOn = v; if (master) master.gain.value = v ? 0.9 : 0; }
export function setMusic(v) { musicOn = v; syncBgm(); }

// 매 프레임 호출: heat = 지금 굽는 강도 합
export function sizzle(heat) {
  if (!ctx || !loopGain) return;
  loopGain.gain.setTargetAtTime(sfxOn ? Math.min(0.55, heat * 0.16) : 0, ctx.currentTime, 0.2);
}

// 불이 붙은 패티가 있을 때 장작 타는 소리
export function fireLevel(level) {
  if (!ctx || !fireGain) return;
  fireGain.gain.setTargetAtTime(sfxOn ? Math.min(0.7, level * 0.45) : 0, ctx.currentTime, 0.25);
}

export const sfx = {
  // 패티에 불이 붙는 순간: 가스 점화 + 화륵
  ignite() { play('stove', { vol: 1, rate: 0.8 }); play('sizzle_hit', { vol: 0.8, rate: 0.6 }); play('flip', { vol: 0.4, rate: 0.5, delay: 0.05 }); },
  tap() { play('pop', { vol: 0.5, rate: jitter() }); },
  place() { play('sizzle_hit', { vol: 0.9, rate: jitter(0.04) }); },
  flip() { play('flip', { vol: 0.6, rate: jitter() }); play('sizzle_hit', { vol: 0.7, delay: 0.3, rate: jitter(0.05) }); },
  stack(h = 0) { play(pick('chop1', 'chop2', 'chop3'), { vol: 0.75, rate: jitter(0.05) * (1 + Math.min(h, 20) * 0.008) }); },
  // 재료가 조립대에 닿는 순간 (재료마다 다른 소리)
  land(type, depth = 0) {
    const up = 1 + Math.min(depth, 20) * 0.006;
    switch (type) {
      case 'grease': play(pick('chop1', 'chop2', 'chop3'), { vol: 0.9, rate: 0.78 * jitter(0.04) * up }); break;
      case 'crumbs': play(pick('chop1', 'chop2', 'chop3'), { vol: 0.7, rate: 0.92 * jitter(0.04) * up }); break;
      case 'bits': play(pick('chop1', 'chop2', 'chop3'), { vol: 0.5, rate: 1.15 * jitter(0.05) * up }); break;
      case 'juice': play(pick('chop1', 'chop2'), { vol: 0.5, rate: 1.05 * up }); play('pop', { vol: 0.25, rate: 0.5 }); break;
      case 'leaf': play('pop', { vol: 0.22, rate: 0.6 * jitter(0.08) }); break;
      case 'cheese': play(pick('chop1', 'chop2', 'chop3'), { vol: 0.6, rate: 1.0 * jitter(0.05) * up }); play('splt1', { vol: 0.22, rate: 1.35 }); break; // 툭 + 착 붙는 소리
      case 'egg': play('flip', { vol: 0.45, rate: 0.62 * jitter(0.04) }); break;
      case 'sparkle': play('unlock', { vol: 0.35, rate: 1.2 }); break;
      case 'drops': play(pick('splt1', 'splt2'), { vol: 0.55, rate: jitter(0.06) }); break;
    }
  },
  // 여러 조각 재료의 조각 하나가 닿을 때: 작고 가볍게, 매번 조금씩 다르게
  piece(k, depth = 0) {
    const up = 1 + Math.min(depth, 20) * 0.006;
    const r = { tomato: 1.0, onion: 1.25, pickle: 1.3, mushroom: 1.15, jalapeno: 1.35, avocado: 1.05, truffle: 1.2 }[k] || 1.2;
    play(pick('chop1', 'chop2', 'chop3'), { vol: 0.32 + Math.random() * 0.12, rate: r * jitter(0.08) * up });
    if (k === 'tomato') play('pop', { vol: 0.15, rate: 0.55 * jitter(0.1) });
  },
  // 소스 짜는 소리: 걸쭉한 소스는 낮게, 묽은 소스는 높게
  squirt(k = 'ketchup') {
    const thick = { ketchup: 1, mustard: 1.06, mayo: 0.86, bbq: 0.82, sriracha: 1.14 }[k] || 1;
    play(pick('squirt1', 'squirt2', 'squirt3'), { vol: 0.8, rate: thick * jitter(0.04) });
  },
  squish() { play(pick('chop1', 'chop2'), { vol: 0.45, rate: 0.8 }); },
  trash() { play('trash', { vol: 0.8 }); },
  coin() { play(pick('coin1', 'coin2'), { vol: 0.8 }); },
  buy() { play('unlock', { vol: 0.8 }); play('coin2', { vol: 0.5, delay: 0.08 }); },
  upgrade() { play('stove', { vol: 0.9 }); play('unlock', { vol: 0.6, delay: 0.25 }); },
  book() { play('book', { vol: 0.6 }); },
  error() { play('locked', { vol: 0.7 }); },
  reveal(grade = 0, isNew = false) {
    play(pick('plate1', 'plate2'), { vol: 0.8 });
    play(`jingle${Math.max(0, Math.min(5, grade))}`, { vol: 0.85, delay: 0.25 });
    if (isNew) play('unlock', { vol: 0.6, delay: 0.25 + 0.5 + grade * 0.12 });
  },
};
