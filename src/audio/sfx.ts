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
