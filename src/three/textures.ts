import * as THREE from 'three';

/** 결정적 난수 (같은 시드 → 같은 그림) */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

export function tex(c: HTMLCanvasElement, opts: { repeat?: [number, number]; srgb?: boolean } = {}): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (opts.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opts.repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...opts.repeat);
  }
  t.anisotropy = 4;
  return t;
}

const cache = new Map<string, THREE.Texture>();
function cached<T extends THREE.Texture>(key: string, make: () => T): T {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key) as T;
}

/** 수채 번짐 같은 부드러운 얼룩 */
function wash(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

// ───────────────────────── 하늘 ─────────────────────────
export function skyTexture(mode: 'night' | 'dawn' | 'hell' | 'gray'): THREE.CanvasTexture {
  return cached('sky_' + mode, () => {
    const W = 2048, H = 1024;
    const [c, ctx] = canvas(W, H);
    const pal = {
      night: ['#120e22', '#2b1f48', '#5a4378', '#a17aa6', '#e2b2a8'],
      dawn: ['#3b4a86', '#7f86bd', '#e5a9a0', '#f6cf8e', '#fff0c4'],
      hell: ['#1a0b14', '#3a1424', '#6e2232', '#b5452f', '#e88a4a'],
      gray: ['#1c1c26', '#33334a', '#55566e', '#7d7d92', '#a4a2b0'],
    }[mode];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal[0]);
    g.addColorStop(0.28, pal[1]);
    g.addColorStop(0.43, pal[2]);
    g.addColorStop(0.5, pal[3]);
    g.addColorStop(0.56, pal[4]);
    g.addColorStop(1, pal[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const r = rng(mode.length * 77);
    // 별
    if (mode === 'night' || mode === 'gray') {
      for (let i = 0; i < 700; i++) {
        const y = r() * H * 0.42;
        ctx.globalAlpha = 0.25 + r() * 0.6 * (1 - y / (H * 0.45));
        ctx.fillStyle = '#fff6e0';
        const s = r() < 0.05 ? 2.2 : 1.1;
        ctx.fillRect(r() * W, y, s, s);
      }
      ctx.globalAlpha = 1;
    }
    // 달 / 해 — 정면(u=0.25 → x=W*0.75 가 -z 방향) 쪽에 배치
    const mx = W * 0.79, my = mode === 'dawn' ? H * 0.47 : H * 0.2;
    if (mode !== 'hell') {
      wash(ctx, mx, my, mode === 'dawn' ? 420 : 260, mode === 'dawn' ? '#fff3c8' : '#f3dcc0', mode === 'dawn' ? 0.9 : 0.45);
      ctx.fillStyle = mode === 'dawn' ? '#fffaf0' : '#f8ecd2';
      ctx.beginPath();
      ctx.arc(mx, my, mode === 'dawn' ? 70 : 46, 0, Math.PI * 2);
      ctx.fill();
      if (mode !== 'dawn') {
        ctx.fillStyle = 'rgba(200,170,150,0.35)';
        ctx.beginPath(); ctx.arc(mx - 12, my - 8, 10, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(mx + 14, my + 12, 7, 0, 7); ctx.fill();
      }
    }
    // 뭉게구름 (수채 번짐)
    const cloudCol = { night: '#b89ac4', dawn: '#ffe2c8', hell: '#c2563e', gray: '#8a8aa0' }[mode];
    const shadowCol = { night: '#4b3768', dawn: '#b08fb0', hell: '#5a1c26', gray: '#3e3e52' }[mode];
    for (let k = 0; k < 26; k++) {
      const cx = r() * W, cy = H * (0.26 + r() * 0.26), sc = 0.6 + r() * 1.2;
      for (let j = 0; j < 9; j++) {
        const x = cx + (r() - 0.5) * 260 * sc, y = cy + (r() - 0.5) * 50 * sc;
        wash(ctx, x, y + 18 * sc, 90 * sc, shadowCol, 0.35);
        wash(ctx, x, y, 80 * sc, cloudCol, 0.42);
      }
    }
    // 소용돌이 구름 문양 (전통 운문) 몇 개
    ctx.strokeStyle = mode === 'dawn' ? 'rgba(255,240,220,0.5)' : 'rgba(220,190,230,0.25)';
    ctx.lineWidth = 3;
    for (let k = 0; k < 14; k++) {
      const cx = r() * W, cy = H * (0.3 + r() * 0.2), s = 16 + r() * 22;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.15) {
        const rr = s * (1 - a / (Math.PI * 3.6));
        ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7);
      }
      ctx.stroke();
    }
    return tex(c);
  });
}

// ───────────────────────── 산 (먹 번짐 실루엣) ─────────────────────────
export function mountainTexture(color: string, seed: number, peaks = 5): THREE.CanvasTexture {
  return cached(`mtn_${color}_${seed}`, () => {
    const W = 2048, H = 512;
    const [c, ctx] = canvas(W, H);
    const r = rng(seed);
    const pts: number[] = [];
    const n = 256;
    const peakX = Array.from({ length: peaks }, () => r());
    for (let i = 0; i <= n; i++) {
      const x = i / n;
      let h = 0.15;
      peakX.forEach((p, k) => {
        const d = Math.abs(x - p);
        h = Math.max(h, (0.55 + 0.35 * ((k * 0.37) % 1)) * Math.exp(-d * d * 60));
      });
      h += Math.sin(x * 90 + seed) * 0.012 + (r() - 0.5) * 0.01;
      pts.push(h);
    }
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, color);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    pts.forEach((h, i) => ctx.lineTo((i / n) * W, H - h * H));
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    // 산 능선의 먹 번짐
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 160; i++) {
      const x = r() * W, idx = Math.floor((x / W) * n);
      wash(ctx, x, H - pts[idx] * H + 20 + r() * 80, 40 + r() * 60, 'rgba(255,255,255,1)', 0.05);
      wash(ctx, x, H - pts[idx] * H + 10, 30, 'rgba(10,0,30,1)', 0.08);
    }
    // 소나무 실루엣
    ctx.fillStyle = 'rgba(15,8,25,0.35)';
    for (let i = 0; i < 40; i++) {
      const x = r() * W, idx = Math.floor((x / W) * n), y = H - pts[idx] * H + 6;
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.ellipse(x + (r() - 0.5) * 8, y - j * 6, 10 - j * 2.5, 3, 0, 0, 7);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    const t = tex(c);
    t.wrapS = THREE.RepeatWrapping;
    return t;
  });
}

// ───────────────────────── 지면: 박석 마당 ─────────────────────────
export function stoneTexture(): THREE.CanvasTexture {
  return cached('stone', () => {
    const S = 1024;
    const [c, ctx] = canvas(S, S);
    ctx.fillStyle = '#3a3248';
    ctx.fillRect(0, 0, S, S);
    const r = rng(9);
    const rows = 9;
    for (let y = 0; y < rows; y++) {
      let x = -r() * 60;
      const h = S / rows;
      while (x < S) {
        const w = 70 + r() * 90;
        const l = 38 + r() * 14;
        ctx.fillStyle = `hsl(${262 + r() * 18}, ${10 + r() * 10}%, ${l}%)`;
        ctx.beginPath();
        const pad = 4 + r() * 3;
        ctx.roundRect(x + pad, y * h + pad, w - pad * 2, h - pad * 2, 14);
        ctx.fill();
        // 돌 표면 번짐
        wash(ctx, x + w * 0.4, y * h + h * 0.35, w * 0.4, 'rgba(255,240,255,1)', 0.08);
        x += w;
      }
    }
    return tex(c, { repeat: [6, 6] });
  });
}

// ───────────────────────── 나무 결 ─────────────────────────
export function woodTexture(base = '#7a4a2e', seed = 3): THREE.CanvasTexture {
  return cached(`wood_${base}_${seed}`, () => {
    const W = 512, H = 512;
    const [c, ctx] = canvas(W, H);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const r = rng(seed);
    for (let i = 0; i < 90; i++) {
      const y = r() * H;
      ctx.strokeStyle = r() < 0.5 ? 'rgba(40,18,8,0.25)' : 'rgba(255,220,180,0.10)';
      ctx.lineWidth = 1 + r() * 3;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 4 + Math.sin(x * 0.005 + i * 3) * 10);
      ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const x = r() * W, y = r() * H;
      ctx.strokeStyle = 'rgba(40,18,8,0.3)';
      ctx.beginPath();
      ctx.ellipse(x, y, 18, 6, 0, 0, 7);
      ctx.stroke();
    }
    return tex(c, { repeat: [1, 1] });
  });
}

// ───────────────────────── 기와 ─────────────────────────
export function roofTexture(): THREE.CanvasTexture {
  return cached('roof', () => {
    const W = 512, H = 512;
    const [c, ctx] = canvas(W, H);
    ctx.fillStyle = '#3b3550';
    ctx.fillRect(0, 0, W, H);
    const cols = 16;
    for (let i = 0; i < cols; i++) {
      const x = (i / cols) * W;
      const g = ctx.createLinearGradient(x, 0, x + W / cols, 0);
      g.addColorStop(0, '#2a2438');
      g.addColorStop(0.35, '#6a6284');
      g.addColorStop(0.6, '#4d4664');
      g.addColorStop(1, '#221d30');
      ctx.fillStyle = g;
      ctx.fillRect(x + 2, 0, W / cols - 4, H);
    }
    // 기와 마디
    ctx.strokeStyle = 'rgba(20,14,30,0.55)';
    ctx.lineWidth = 3;
    for (let y = 0; y < H; y += 32) {
      for (let i = 0; i < cols; i++) {
        const x = (i / cols) * W;
        ctx.beginPath();
        ctx.arc(x + W / cols / 2, y, W / cols / 2 - 2, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
    return tex(c, { repeat: [1, 1] });
  });
}

// ───────────────────────── 단청 띠 ─────────────────────────
export function dancheongTexture(): THREE.CanvasTexture {
  return cached('dancheong', () => {
    const W = 1024, H = 128;
    const [c, ctx] = canvas(W, H);
    ctx.fillStyle = '#2f7a6a';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1f4f5f';
    ctx.fillRect(0, 0, W, 14);
    ctx.fillRect(0, H - 14, W, 14);
    for (let x = 40; x < W; x += 128) {
      // 연꽃 머리초
      ctx.fillStyle = '#c23b2e';
      ctx.beginPath(); ctx.arc(x, H / 2, 30, 0, 7); ctx.fill();
      ctx.fillStyle = '#f2e6c8';
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 20, H / 2 + Math.sin(a) * 20, 9, 5, a, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#e8b84a';
      ctx.beginPath(); ctx.arc(x, H / 2, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#d9d0ee';
      ctx.fillRect(x + 40, 26, 6, H - 52);
      ctx.fillStyle = '#c23b2e';
      ctx.fillRect(x + 52, 30, 18, H - 60);
    }
    return tex(c);
  });
}

// ───────────────────────── 창호지 문살 (불빛) ─────────────────────────
export function latticeTexture(): THREE.CanvasTexture {
  return cached('lattice', () => {
    const W = 256, H = 512;
    const [c, ctx] = canvas(W, H);
    const g = ctx.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H / 2, H * 0.7);
    g.addColorStop(0, '#ffe2a8');
    g.addColorStop(1, '#d99a58');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#5a2e1c';
    ctx.lineWidth = 6;
    for (let x = 0; x <= W; x += W / 4) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += H / 9) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.lineWidth = 14;
    ctx.strokeRect(0, 0, W, H);
    return tex(c);
  });
}

// ───────────────────────── 한지 ─────────────────────────
export function hanjiTexture(base = '#efe5cf'): THREE.CanvasTexture {
  return cached('hanji_' + base, () => {
    const S = 512;
    const [c, ctx] = canvas(S, S);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    const r = rng(5);
    for (let i = 0; i < 600; i++) {
      ctx.strokeStyle = `rgba(150,120,80,${0.04 + r() * 0.06})`;
      ctx.lineWidth = 0.6 + r();
      const x = r() * S, y = r() * S, a = r() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10 + 4, x + Math.cos(a) * 22, y + Math.sin(a) * 22);
      ctx.stroke();
    }
    for (let i = 0; i < 30; i++) wash(ctx, r() * S, r() * S, 40 + r() * 60, 'rgba(180,140,90,1)', 0.05);
    return tex(c);
  });
}

/** 장부 펼친 면: 세로 괘선 + 한자 획 */
export function ledgerTexture(): THREE.CanvasTexture {
  return cached('ledger', () => {
    const W = 512, H = 360;
    const [c, ctx] = canvas(W, H);
    ctx.drawImage(hanjiTexture().image as HTMLCanvasElement, 0, 0, W, H);
    ctx.strokeStyle = 'rgba(160,40,30,0.55)';
    ctx.lineWidth = 2;
    for (let x = 30; x < W - 20; x += 30) { ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, H - 24); ctx.stroke(); }
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.stroke();
    const r = rng(12);
    ctx.fillStyle = 'rgba(30,20,30,0.75)';
    for (let x = 45; x < W - 30; x += 30) {
      if (Math.abs(x - W / 2) < 16) continue;
      for (let y = 40; y < H - 60; y += 22) {
        if (r() < 0.25) continue;
        ctx.fillRect(x - 7 + r() * 3, y, 10 + r() * 4, 2.2);
        ctx.fillRect(x - 2, y - 5, 2.2, 10 + r() * 6);
      }
    }
    // 붉은 인장 하나
    ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 4; ctx.strokeRect(W - 120, H - 110, 60, 60);
    ctx.fillStyle = 'rgba(179,38,30,0.7)'; ctx.fillRect(W - 112, H - 102, 44, 44);
    return tex(c);
  });
}

// ───────────────────────── 직물 무늬 ─────────────────────────
export function fabricTexture(base: string, kind: 'cloud' | 'dots' | 'stripe' | 'plain' | 'check' | 'knit', ink = 'rgba(255,255,255,0.18)'): THREE.CanvasTexture {
  return cached(`fab_${base}_${kind}_${ink}`, () => {
    const S = 256;
    const [c, ctx] = canvas(S, S);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, S, S);
    // 은은한 수채 얼룩
    const r = rng(base.length + kind.length);
    for (let i = 0; i < 10; i++) wash(ctx, r() * S, r() * S, 60, 'rgba(255,255,255,1)', 0.04);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    if (kind === 'cloud') {
      ctx.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        const cx = (k % 2) * 128 + 64, cy = Math.floor(k / 2) * 128 + 64;
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          ctx.arc(cx + (j - 1) * 18, cy - (j === 1 ? 8 : 0), 13, Math.PI * 0.9, Math.PI * 2.2);
          ctx.stroke();
        }
        ctx.beginPath(); ctx.moveTo(cx - 34, cy + 10); ctx.quadraticCurveTo(cx, cy + 22, cx + 40, cy + 6); ctx.stroke();
      }
    } else if (kind === 'dots') {
      for (let y = 16; y < S; y += 32) for (let x = (y / 32) % 2 ? 0 : 16; x < S; x += 32) { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }
    } else if (kind === 'stripe') {
      for (let x = 0; x < S; x += 24) ctx.fillRect(x, 0, 3, S);
    } else if (kind === 'check') {
      for (let x = 0; x < S; x += 32) { ctx.fillRect(x, 0, 6, S); ctx.fillRect(0, x, S, 6); }
    } else if (kind === 'knit') {
      ctx.lineWidth = 2;
      for (let x = 0; x < S; x += 16) for (let y = 0; y < S; y += 16) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y + 12); ctx.lineTo(x + 16, y); ctx.stroke(); }
    }
    return tex(c, { repeat: [2, 2] });
  });
}

// ───────────────────────── 일월오봉도 ─────────────────────────
export function irworobongdoTexture(): THREE.CanvasTexture {
  return cached('irwol', () => {
    const W = 1024, H = 512;
    const [c, ctx] = canvas(W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a3f7a');
    bg.addColorStop(1, '#3f5a9a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    // 해와 달
    ctx.fillStyle = '#d23a2a'; ctx.beginPath(); ctx.arc(W * 0.18, H * 0.2, 42, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4efe2'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.2, 42, 0, 7); ctx.fill();
    // 다섯 봉우리
    const peaks = [0.12, 0.31, 0.5, 0.69, 0.88];
    const hs = [0.48, 0.58, 0.78, 0.58, 0.48];
    peaks.forEach((p, i) => {
      const x = p * W, top = H - hs[i] * H;
      const g = ctx.createLinearGradient(0, top, 0, H);
      g.addColorStop(0, '#2d8a6a');
      g.addColorStop(0.5, '#1d5a4e');
      g.addColorStop(1, '#183a3a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 120, H * 0.82);
      ctx.quadraticCurveTo(x - 50, top + 30, x, top);
      ctx.quadraticCurveTo(x + 50, top + 30, x + 120, H * 0.82);
      ctx.fill();
      ctx.strokeStyle = 'rgba(200,240,210,0.5)';
      ctx.lineWidth = 2;
      for (let k = 1; k < 5; k++) {
        ctx.beginPath();
        ctx.moveTo(x - 20 * k, top + 40 * k);
        ctx.lineTo(x, top + 30 * k - 10);
        ctx.lineTo(x + 20 * k, top + 40 * k);
        ctx.stroke();
      }
    });
    // 소나무 (붉은 줄기)
    [0.04, 0.96].forEach((p) => {
      const x = p * W;
      ctx.strokeStyle = '#8a3a2a'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(x, H); ctx.quadraticCurveTo(x + 20, H * 0.6, x - 5, H * 0.35); ctx.stroke();
      ctx.fillStyle = '#2f6a3a';
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.ellipse(x + (k % 2 ? 26 : -26), H * (0.38 + k * 0.1), 34, 12, 0, 0, 7); ctx.fill(); }
    });
    // 물결
    ctx.fillStyle = '#4a7ac0';
    ctx.fillRect(0, H * 0.82, W, H * 0.18);
    ctx.strokeStyle = '#e8f0ff'; ctx.lineWidth = 3;
    for (let y = H * 0.85; y < H; y += 18) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 30) ctx.arc(x + 15, y, 15, Math.PI, 0);
      ctx.stroke();
    }
    return tex(c);
  });
}

// ───────────────────────── 현판 ─────────────────────────
export function plaqueTexture(text: string, bg = '#8e1f1a', fg = '#f1cf6a'): THREE.CanvasTexture {
  return cached(`plaque_${text}_${bg}`, () => {
    const W = 512, H = 256;
    const [c, ctx] = canvas(W, H);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = fg; ctx.lineWidth = 10; ctx.strokeRect(14, 14, W - 28, H - 28);
    ctx.lineWidth = 3; ctx.strokeRect(30, 30, W - 60, H - 60);
    ctx.fillStyle = fg;
    ctx.font = `900 ${text.length > 2 ? 110 : 150}px "Noto Serif KR", "Nanum Myeongjo", "Noto Serif CJK KR", serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, H / 2 + 8);
    return tex(c);
  });
}

/** 부드러운 원형 스프라이트 (반딧불·안개) */
export function softSprite(kind: 'dot' | 'mist' = 'dot'): THREE.CanvasTexture {
  return cached('sprite_' + kind, () => {
    const S = 128;
    const [c, ctx] = canvas(S, S);
    if (kind === 'dot') {
      wash(ctx, S / 2, S / 2, S / 2, 'rgba(255,255,255,1)', 1);
    } else {
      const r = rng(31);
      for (let i = 0; i < 14; i++) wash(ctx, S / 2 + (r() - 0.5) * 60, S / 2 + (r() - 0.5) * 24, 26 + r() * 20, 'rgba(255,255,255,1)', 0.35);
    }
    return tex(c);
  });
}

/** 종이 결 노이즈 (후처리용, 반복) */
export function paperGrainTexture(): THREE.CanvasTexture {
  return cached('grain', () => {
    const S = 512;
    const [c, ctx] = canvas(S, S);
    const img = ctx.createImageData(S, S);
    const r = rng(77);
    for (let i = 0; i < S * S; i++) {
      const v = 128 + (r() - 0.5) * 50;
      img.data.set([v, v, v, 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
    // 섬유
    for (let i = 0; i < 900; i++) {
      ctx.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)';
      const x = r() * S, y = r() * S, a = r() * 6.28;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); ctx.stroke();
    }
    const t = tex(c, { repeat: [1, 1], srgb: false });
    return t;
  });
}
