// WebAudio로 합성한 자연스러운 효과음 (지글지글, 톡, 코인 벨, 발견 화음)
let ctx = null, master = null, sizzleGain = null, crackleGain = null, enabled = true;
let noiseBuf = null;

function init() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.7;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  // 노이즈 버퍼
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 지글지글 베이스 (밴드패스 노이즈)
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf; src.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 5200; bp.Q.value = 0.6;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
  sizzleGain = ctx.createGain(); sizzleGain.gain.value = 0;
  src.connect(bp).connect(hp).connect(sizzleGain).connect(master);
  src.start();
  crackleGain = ctx.createGain(); crackleGain.gain.value = 1; crackleGain.connect(master);
  return true;
}

export function unlock() {
  if (!init()) return;
  if (ctx.state === 'suspended') ctx.resume();
}
export function setEnabled(v) { enabled = v; if (master) master.gain.value = v ? 0.7 : 0; }

let crackleT = 0;
// 매 프레임 호출: heat = 지금 굽는 강도 합 (0..)
export function sizzle(heat, dt) {
  if (!ctx || !enabled) return;
  const target = Math.min(0.11, heat * 0.035);
  sizzleGain.gain.setTargetAtTime(target, ctx.currentTime, 0.15);
  crackleT -= dt;
  if (heat > 0.05 && crackleT <= 0) {
    crackleT = 0.02 + Math.random() * (0.18 / Math.min(3, heat + 0.2));
    pop(2500 + Math.random() * 4000, 0.012 + Math.random() * 0.02, 0.05 + Math.random() * 0.12 * Math.min(1, heat));
  }
}

function pop(freq, dur, vol) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 2;
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(crackleGain);
  s.start(t, Math.random() * 1.5, dur + 0.02);
}

function tone(freq, t0, dur, vol, type = 'sine', bend = 0) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (bend) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * bend), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function whoosh(dur, from, to, vol) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
  const t = ctx.currentTime;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random(), dur + 0.05);
}

export const sfx = {
  tap() { if (!ctx || !enabled) return; tone(520, ctx.currentTime, 0.08, 0.08, 'sine', 0.6); },
  place() { // 그릴에 '치익'
    if (!ctx || !enabled) return;
    whoosh(0.5, 7000, 3000, 0.25);
    for (let i = 0; i < 8; i++) setTimeout(() => pop(3000 + Math.random() * 3000, 0.02, 0.15), i * 25);
  },
  flip() {
    if (!ctx || !enabled) return;
    whoosh(0.22, 600, 2400, 0.12);
    setTimeout(() => { if (!ctx) return; tone(140, ctx.currentTime, 0.12, 0.25, 'sine', 0.5); whoosh(0.4, 6500, 3000, 0.22); }, 260);
  },
  stack(h = 0) { // 조립대에 '톡'
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    tone(220 + h * 6, t, 0.12, 0.22, 'sine', 0.45);
    tone(880 + h * 20, t, 0.04, 0.04, 'triangle', 0.7);
  },
  squish() { if (!ctx || !enabled) return; whoosh(0.12, 900, 400, 0.12); tone(300, ctx.currentTime, 0.08, 0.08, 'sine', 0.7); },
  trash() { if (!ctx || !enabled) return; whoosh(0.25, 1800, 300, 0.18); },
  coin() {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    [[1318.5, 0], [1975.5, 0.07]].forEach(([f, d]) => { tone(f, t + d, 0.5, 0.09); tone(f * 2.76, t + d, 0.25, 0.015); });
  },
  buy() {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    [659.3, 830.6, 987.8, 1318.5].forEach((f, i) => tone(f, t + i * 0.06, 0.45, 0.07));
  },
  error() { if (!ctx || !enabled) return; const t = ctx.currentTime; tone(220, t, 0.12, 0.1, 'triangle'); tone(196, t + 0.1, 0.16, 0.1, 'triangle'); },
  reveal(grade = 0, isNew = false) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime + 0.05;
    whoosh(0.6, 400, 5000, 0.12 + grade * 0.03);
    const base = [261.6, 293.7, 329.6, 349.2, 392, 440][grade];
    const chord = [1, 1.25, 1.5, 2, 2.5, 3];
    const n = 3 + Math.min(3, grade);
    for (let i = 0; i < n; i++) {
      tone(base * chord[i], t + 0.25 + i * 0.08, 1.6, 0.06, 'sine');
      tone(base * chord[i] * 2, t + 0.25 + i * 0.08, 0.8, 0.015, 'triangle');
    }
    if (isNew) for (let i = 0; i < 6 + grade * 2; i++) tone(2000 + Math.random() * 3000, t + 0.5 + i * 0.05, 0.3, 0.012);
  },
};
