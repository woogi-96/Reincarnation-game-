/**
 * 효과음 — WebAudio 로 직접 합성 (외부 음원 없이 단일 HTML 에 포함)
 * 도장 쾅 / 시간 경고 / 정답 / 오답 / 종이 넘김 / 엽전
 */
let ctx: AudioContext | null = null;
let muted = false;
try {
  muted = localStorage.getItem('jeoseung.muted') === '1';
} catch { /* noop */ }

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function isMuted() { return muted; }
export function setMuted(m: boolean) {
  muted = m;
  setTimeout(() => (m ? stopMusic() : music.refresh()), 0);
  try { localStorage.setItem('jeoseung.muted', m ? '1' : '0'); } catch { /* noop */ }
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, when = 0, slideTo?: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + when;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number, filterFreq: number, when = 0) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime + when;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2);
  const s = a.createBufferSource();
  s.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filterFreq;
  const g = a.createGain();
  g.gain.value = gain;
  s.connect(f).connect(g).connect(a.destination);
  s.start(t);
}

export const sfx = {
  stamp() { tone(130, 0.28, 'sine', 0.7, 0, 45); noise(0.18, 0.6, 900); },
  tick() { tone(1200, 0.06, 'square', 0.06); },
  warn() { tone(880, 0.09, 'triangle', 0.15); tone(660, 0.12, 'triangle', 0.12, 0.1); },
  correct() { [523, 659, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.18, i * 0.08)); },
  mercy() { [440, 554, 659, 880].forEach((f, i) => tone(f, 0.5, 'sine', 0.14, i * 0.1)); },
  wrong() { tone(220, 0.25, 'sawtooth', 0.12, 0, 160); tone(180, 0.3, 'sawtooth', 0.1, 0.12, 120); },
  page() { noise(0.25, 0.25, 3000); },
  coin() { tone(1567, 0.12, 'square', 0.06); tone(2093, 0.18, 'square', 0.05, 0.06); },
  bell() { tone(1318, 0.9, 'sine', 0.18); tone(2637, 0.6, 'sine', 0.05); },
  reveal() { [392, 523, 659, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, i * 0.06)); },
  click() { tone(500, 0.04, 'triangle', 0.08); },
};

// ───────────────────────── 배경음악 (생성형 국악풍) ─────────────────────────
/** 맵마다 음계·빠르기·음색이 다른 가야금풍 뜯기 + 지속음. 외부 음원 없이 실시간 합성. */
type Track = 'title' | 'jeoseung' | 'iseung' | 'court' | 'shop' | 'heaven' | 'reborn' | 'hell';
const TRACKS: Record<Track, { root: number; scale: number[]; tempo: number; density: number; oct: number[]; drone: number; drum: boolean; bright: number }> = {
  title: { root: 146.8, scale: [0, 2, 5, 7, 9], tempo: 0.55, density: 0.55, oct: [1, 2], drone: 0.04, drum: false, bright: 0.6 },
  jeoseung: { root: 146.8, scale: [0, 3, 5, 7, 10], tempo: 0.6, density: 0.5, oct: [1, 2], drone: 0.045, drum: false, bright: 0.5 },
  iseung: { root: 196, scale: [0, 2, 4, 7, 9], tempo: 0.5, density: 0.45, oct: [1, 2], drone: 0.02, drum: false, bright: 0.7 },
  court: { root: 130.8, scale: [0, 3, 5, 7, 10], tempo: 0.75, density: 0.4, oct: [1, 2], drone: 0.05, drum: true, bright: 0.4 },
  shop: { root: 220, scale: [0, 2, 4, 7, 9], tempo: 0.32, density: 0.6, oct: [1, 2], drone: 0.015, drum: true, bright: 0.8 },
  heaven: { root: 261.6, scale: [0, 2, 4, 7, 9], tempo: 0.6, density: 0.5, oct: [1, 2, 3], drone: 0.03, drum: false, bright: 1 },
  reborn: { root: 174.6, scale: [0, 2, 5, 7, 10], tempo: 0.65, density: 0.45, oct: [1, 2], drone: 0.04, drum: false, bright: 0.6 },
  hell: { root: 110, scale: [0, 1, 5, 7, 8], tempo: 0.55, density: 0.5, oct: [1, 2], drone: 0.06, drum: true, bright: 0.35 },
};

let musicTimer: ReturnType<typeof setInterval> | null = null;
let current: Track | null = null;
let droneNodes: OscillatorNode[] = [];
let droneGain: GainNode | null = null;
let step = 0;

function pluck(freq: number, gain: number, bright: number) {
  const a = ac();
  if (!a) return;
  const t = a.currentTime;
  const o = a.createOscillator();
  const o2 = a.createOscillator();
  const f = a.createBiquadFilter();
  const g = a.createGain();
  o.type = 'triangle';
  o2.type = 'sawtooth';
  o.frequency.setValueAtTime(freq * 1.015, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + 0.08); // 농현 느낌
  o2.frequency.setValueAtTime(freq, t);
  f.type = 'lowpass';
  f.frequency.setValueAtTime(900 + bright * 2400, t);
  f.frequency.exponentialRampToValueAtTime(400, t + 1.2);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  const g2 = a.createGain();
  g2.gain.value = 0.25;
  o.connect(f);
  o2.connect(g2).connect(f);
  f.connect(g).connect(a.destination);
  o.start(t); o2.start(t);
  o.stop(t + 1.7); o2.stop(t + 1.7);
}

function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  try {
    const a = ctx;
    if (droneGain && a) droneGain.gain.setTargetAtTime(0.0001, a.currentTime, 0.4);
    const nodes = droneNodes;
    setTimeout(() => nodes.forEach((n) => { try { n.stop(); } catch { /* noop */ } }), 1500);
  } catch { /* noop */ }
  droneNodes = [];
  droneGain = null;
}

export const music = {
  play(track: Track) {
    if (muted) { stopMusic(); current = track; return; }
    if (track === current && musicTimer) return;
    stopMusic();
    current = track;
    const a = ac();
    if (!a) return;
    const T = TRACKS[track];
    // 지속음
    droneGain = a.createGain();
    droneGain.gain.value = 0.0001;
    droneGain.gain.setTargetAtTime(T.drone, a.currentTime, 1.2);
    droneGain.connect(a.destination);
    [T.root / 2, (T.root / 2) * 1.5].forEach((f, i) => {
      const o = a.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const lfo = a.createOscillator();
      const lg = a.createGain();
      lfo.frequency.value = 0.1 + i * 0.07;
      lg.gain.value = 1.5;
      lfo.connect(lg).connect(o.frequency);
      o.connect(droneGain!);
      o.start(); lfo.start();
      droneNodes.push(o, lfo);
    });
    step = 0;
    let lastDeg = 2;
    musicTimer = setInterval(() => {
      step++;
      if (Math.random() < T.density) {
        lastDeg = Math.max(0, Math.min(T.scale.length * T.oct.length - 1, lastDeg + Math.round((Math.random() - 0.5) * 3)));
        const oct = T.oct[Math.floor(lastDeg / T.scale.length)] ?? 1;
        const semi = T.scale[lastDeg % T.scale.length];
        pluck(T.root * oct * Math.pow(2, semi / 12), 0.07, T.bright);
        if (Math.random() < 0.15) setTimeout(() => pluck(T.root * oct * Math.pow(2, semi / 12) * 1.5, 0.04, T.bright), 120);
      }
      if (T.drum && step % 4 === 0) { tone(70, 0.25, 'sine', 0.12, 0, 45); if (step % 8 === 4) noise(0.08, 0.05, 1600); }
    }, T.tempo * 1000);
  },
  stop() { stopMusic(); current = null; },
  refresh() { const c = current; current = null; if (c) music.play(c); },
};
