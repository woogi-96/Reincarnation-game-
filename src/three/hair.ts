import * as THREE from 'three';
import type { HairStyle } from '../data/types';
import { mesh, shade, toon } from './materials';
import { rng } from './textures';

/**
 * 머리카락 한 가닥(lock) — 곡선을 따라 납작하고 끝이 뾰족한 리본 튜브.
 * 단면의 넓은 면이 머리 중심 바깥쪽을 향하도록 프레임을 직접 계산한다.
 */
export function lockGeometry(points: THREE.Vector3[], width: number, thick: number, center = new THREE.Vector3(), segs = 18, radial = 8): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const pos: number[] = [];
  const idx: number[] = [];
  const tan = new THREE.Vector3(), out = new THREE.Vector3(), bin = new THREE.Vector3(), nor = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    curve.getTangentAt(t, tan);
    out.copy(p).sub(center).normalize();
    bin.crossVectors(tan, out);
    if (bin.lengthSq() < 1e-6) bin.set(1, 0, 0);
    bin.normalize();
    nor.crossVectors(bin, tan).normalize();
    const prof = t < 0.1 ? 0.75 + 0.25 * (t / 0.1) : Math.pow(1 - (t - 0.1) / 0.9, 0.75);
    const w = width * prof * 0.5 + 0.0005;
    const th = thick * (0.4 + 0.6 * prof) * 0.5 + 0.0003;
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cx = Math.cos(a), cy = Math.sin(a);
      // 살짝 오목한 단면 (머리 결 느낌)
      const bend = -0.35 * th * (1 - cx * cx);
      pos.push(
        p.x + bin.x * cx * w + nor.x * (cy * th + bend),
        p.y + bin.y * cx * w + nor.y * (cy * th + bend),
        p.z + bin.z * cx * w + nor.z * (cy * th + bend),
      );
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial);
      const c = (i + 1) * radial + j, d = (i + 1) * radial + ((j + 1) % radial);
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** 구면 좌표 (θ: 정수리에서 내려오는 각도°, φ: 정면 0°, +x 방향 양수) */
export function sp(theta: number, phi: number, r: number): THREE.Vector3 {
  const t = THREE.MathUtils.degToRad(theta), p = THREE.MathUtils.degToRad(phi);
  return new THREE.Vector3(r * Math.sin(t) * Math.sin(p), r * Math.cos(t), r * Math.sin(t) * Math.cos(p));
}

interface LockSpec { path: [number, number, number][]; w: number; t: number; drop?: number[] }

/**
 * 헤어스타일 조립. R = 머리 반지름. 반환 그룹은 머리 중심 기준.
 */
export function buildHair(style: HairStyle, color: string, R: number, seed = 1): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hair';
  if (style === 'bald') {
    // 옆·뒷머리 띠만
    const band = new THREE.SphereGeometry(R * 1.035, 32, 16, Math.PI * 0.85, Math.PI * 1.3, Math.PI * 0.42, Math.PI * 0.2);
    g.add(mesh(band, toon(color, { side: THREE.DoubleSide })));
    return g;
  }
  const mat = toon(color);
  const matHi = toon(shade(color, 0.08));
  const matLo = toon(shade(color, -0.08), { side: THREE.DoubleSide });
  const r = rng(seed * 31 + style.length);
  const jitter = (a: number) => (r() - 0.5) * a;

  // 두피 캡 — 이마 라인을 스타일별로 깎아 자연스러운 헤어라인을 만든다
  const front = ({ slick: 50, bun: 52, ponytail: 52, side: 46, perm: 50 } as Record<string, number>)[style] ?? 42;
  const temple = front + 18;
  const hairline = (phiDeg: number) => {
    const a = Math.abs(phiDeg);
    if (a < 60) return front + (temple - front) * (a / 60) ** 2;
    if (a < 95) return temple + (84 - temple) * ((a - 60) / 35);
    if (a < 140) return 84 + (style === 'long' || style === 'bob' ? 30 : 26) * ((a - 95) / 45);
    return style === 'long' || style === 'bob' ? 114 : 110;
  };
  const cap = new THREE.SphereGeometry(R * 1.04, 48, 32, 0, Math.PI * 2, 0, Math.PI * 0.66);
  {
    const p = cap.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const rr = v.length();
      const th = THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(v.y / rr, -1, 1)));
      const ph = THREE.MathUtils.radToDeg(Math.atan2(v.x, v.z));
      const lim = hairline(ph);
      if (th > lim) {
        const q = sp(lim, ph, rr);
        p.setXYZ(i, q.x, q.y, q.z);
      }
    }
    cap.computeVertexNormals();
  }
  g.add(mesh(cap, mat));

  const locks: LockSpec[] = [];
  const add = (path: [number, number, number][], w: number, t: number) => locks.push({ path, w, t });

  const bangs = (count: number, from: number, to: number, endTheta: number, len = 1) => {
    for (let i = 0; i < count; i++) {
      const phi = from + ((to - from) * i) / Math.max(1, count - 1) + jitter(4);
      const curl = phi > 0 ? 6 : -6;
      add([[6, phi * 0.3, 1.06], [30, phi * 0.85, 1.14], [52 * len, phi, 1.15], [endTheta + jitter(6), phi + curl, 1.08]], R * 0.62, R * 0.12);
    }
  };
  const sideFall = (phis: number[], endY: number, flare = 1.12) => {
    for (const phi0 of phis) {
      const phi = phi0 + jitter(5);
      const a = sp(25, phi, R * 1.1), b = sp(70, phi, R * 1.14), c = sp(100, phi, R * 1.12);
      const d = c.clone().setY(endY * 0.55).multiply(new THREE.Vector3(flare, 1, flare));
      const e = c.clone().setY(endY).multiply(new THREE.Vector3(flare * 1.02, 1, flare * 1.02));
      locks.push({ path: [a, b, c, d, e].map((v) => [v.x, v.y, v.z]) as never, w: R * 0.7, t: R * 0.13, drop: [1] });
    }
  };

  switch (style) {
    case 'short': {
      bangs(7, -48, 48, 64);
      for (const phi of [-75, -95, 75, 95]) add([[20, phi * 0.6, 1.06], [60, phi, 1.14], [92 + jitter(6), phi + (phi > 0 ? 6 : -6), 1.08]], R * 0.5, R * 0.12);
      for (let phi = 120; phi <= 240; phi += 20) add([[10, phi, 1.06], [60, phi, 1.13], [112 + jitter(6), phi + jitter(10), 1.06]], R * 0.55, R * 0.12);
      break;
    }
    case 'spiky': {
      for (let i = 0; i < 16; i++) {
        const phi = -150 + i * 20 + jitter(8);
        const th = 25 + r() * 35;
        const base = sp(th - 15, phi, R * 1.02), mid = sp(th, phi, R * 1.18), tip = sp(th + 12, phi + jitter(20), R * 1.38);
        tip.y += R * 0.25;
        locks.push({ path: [base, mid, tip].map((v) => [v.x, v.y, v.z]) as never, w: R * 0.5, t: R * 0.14 });
      }
      bangs(5, -40, 40, 58);
      break;
    }
    case 'slick': {
      for (let i = 0; i < 9; i++) {
        const phi = -60 + i * 15;
        add([[58, phi, 1.04], [30, phi * 0.9, 1.13], [5, phi * 0.6 + 180, 1.12], [70, 180 + phi * 0.5, 1.1], [105, 180 + phi * 0.7, 1.05]], R * 0.42, R * 0.08);
      }
      // 앞머리 볼륨 한 가닥
      add([[60, -20, 1.05], [40, -5, 1.2], [25, 20, 1.17], [20, 60, 1.1]], R * 0.55, R * 0.12);
      break;
    }
    case 'side': {
      // 가르마(왼쪽)에서 오른쪽으로 넘김
      for (let i = 0; i < 9; i++) {
        const th = 12 + i * 6;
        add([[th, -40, 1.04], [th + 6, 0, 1.15], [th + 22, 45, 1.14], [th + 45, 75, 1.08]], R * 0.48, R * 0.1);
      }
      for (const phi of [-60, -80, -100]) add([[30, phi, 1.06], [70, phi, 1.12], [95, phi - 5, 1.06]], R * 0.5, R * 0.11);
      for (let phi = 120; phi <= 240; phi += 24) add([[10, phi, 1.06], [60, phi, 1.12], [108, phi, 1.06]], R * 0.55, R * 0.11);
      break;
    }
    case 'long': {
      bangs(8, -40, 40, 66);
      sideFall([-62, -78, 62, 78], -R * 2.4, 1.1);
      sideFall([-100, -125, -150, -175, 100, 125, 150, 175, 190], -R * 2.9, 1.15);
      // 안쪽 머리 커튼
      const curtain = new THREE.CylinderGeometry(R * 1.02, R * 1.2, R * 2.6, 24, 1, true, Math.PI * 0.55, Math.PI * 0.9);
      g.add(mesh(curtain, matLo, { pos: [0, -R * 1.3, -R * 0.05] }));
      break;
    }
    case 'bob': {
      bangs(7, -40, 40, 68);
      sideFall([-65, -85, -110, -135, -160, 65, 85, 110, 135, 160, 180], -R * 1.15, 1.08);
      const curtain = new THREE.CylinderGeometry(R * 1.02, R * 1.1, R * 1.2, 24, 1, true, Math.PI * 0.5, Math.PI);
      g.add(mesh(curtain, matLo, { pos: [0, -R * 0.55, 0] }));
      break;
    }
    case 'ponytail': {
      // 이마를 드러낸 앞머리 + 옆 잔머리
      for (let i = 0; i < 7; i++) {
        const phi = -45 + i * 15;
        add([[62, phi, 1.04], [30, phi * 0.8, 1.12], [8, phi * 0.4 + 180, 1.1], [70, 180, 1.06]], R * 0.45, R * 0.08);
      }
      for (const s of [-1, 1]) add([[58, s * 55, 1.06], [85, s * 62, 1.1], [112, s * 58, 1.06]], R * 0.22, R * 0.06);
      // 묶음 + 꼬리
      const tieP = sp(78, 180, R * 1.1);
      g.add(mesh(new THREE.TorusGeometry(R * 0.16, R * 0.06, 8, 16), toon('#b3261e'), { pos: [tieP.x, tieP.y, tieP.z], rot: [0.2, 0, 0] }));
      for (let i = 0; i < 6; i++) {
        const ox = jitter(R * 0.25);
        const pts = [tieP.clone(), tieP.clone().add(new THREE.Vector3(ox, -R * 0.4, -R * 0.35)), tieP.clone().add(new THREE.Vector3(ox * 1.5, -R * 1.4, -R * 0.4)), tieP.clone().add(new THREE.Vector3(ox * 2, -R * 2.4, -R * 0.1))];
        locks.push({ path: pts.map((v) => [v.x, v.y, v.z]) as never, w: R * 0.5, t: R * 0.2 });
      }
      break;
    }
    case 'bun': {
      for (let i = 0; i < 9; i++) {
        const phi = -60 + i * 15;
        add([[62, phi, 1.04], [30, phi * 0.85, 1.11], [10, phi * 0.4 + 180, 1.1], [62, 180, 1.06]], R * 0.42, R * 0.07);
      }
      const bunP = sp(66, 180, R * 1.25);
      g.add(mesh(new THREE.SphereGeometry(R * 0.42, 20, 14), mat, { pos: [bunP.x, bunP.y, bunP.z], scale: [1.1, 0.95, 0.85] }));
      // 비녀
      g.add(mesh(new THREE.CylinderGeometry(R * 0.035, R * 0.035, R * 1.5, 8), toon('#d9b44a'), { pos: [bunP.x, bunP.y, bunP.z - R * 0.08], rot: [0, 0, Math.PI / 2 - 0.15] }));
      break;
    }
    case 'perm': {
      // 뽀글 파마: 작은 컬 구슬
      const curl = new THREE.SphereGeometry(R * 0.2, 12, 10);
      for (let th = 8; th <= 108; th += 13) {
        const n = Math.max(4, Math.round(Math.sin(THREE.MathUtils.degToRad(th)) * 22));
        for (let k = 0; k < n; k++) {
          const phi = (k / n) * 360 + jitter(10) + th;
          const front = Math.cos(THREE.MathUtils.degToRad(phi));
          if (front > 0.45 && th > 58) continue; // 얼굴 가리지 않게
          if (front > 0.0 && th > 88) continue;
          const p = sp(th + jitter(4), phi, R * (1.1 + r() * 0.06));
          g.add(mesh(curl, r() < 0.5 ? mat : matHi, { pos: [p.x, p.y, p.z], scale: 0.9 + r() * 0.35 }));
        }
      }
      break;
    }
  }

  for (const L of locks) {
    const pts = L.path.map((p) => (L.drop ? new THREE.Vector3(p[0], p[1], p[2]) : sp(p[0], p[1], R * p[2])));
    const geo = lockGeometry(pts, L.w, L.t, new THREE.Vector3(0, -R * 0.2, 0));
    g.add(mesh(geo, r() < 0.3 ? matHi : mat, { outlineWidth: 0.0025 }));
  }
  return g;
}
