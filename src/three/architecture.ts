import * as THREE from 'three';
import { mesh, outlineAll, shade, toon } from './materials';
import { dancheongTexture, hanjiTexture, latticeTexture, ledgerTexture, plaqueTexture, roofTexture, woodTexture } from './textures';

const RED = '#8e2f26';
const STONE = '#8a8296';

/**
 * 한옥 기와지붕 — 높이장(height field) 방식의 우진각/팔작 느낌 지붕.
 * 처마 끝이 모서리로 갈수록 들리는 '앙곡'을 표현한다.
 */
export function buildRoof(X: number, Z: number, H: number, lift = 0.6, segX = 48, segZ = 28): THREE.Group {
  const g = new THREE.Group();
  const L = Math.max(0, X - Z * 0.9);
  const height = (x: number, z: number) => {
    const dz = Math.abs(z) / Z;
    const dx = Math.max(0, Math.abs(x) - L) / (X - L);
    const d = Math.min(1, Math.max(dz, dx));
    const u = Math.abs(x) / X, v = Math.abs(z) / Z;
    const up = lift * Math.pow(d, 3) * Math.max(Math.pow(u, 5), Math.pow(v, 7) * 0.8);
    return H * Math.pow(1 - d, 1.45) + up;
  };
  const geo = new THREE.PlaneGeometry(X * 2, Z * 2, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    // 처마 끝 안허리(모서리가 바깥으로 뻗음)
    const u = Math.abs(x) / X, v = Math.abs(z) / Z;
    const flare = 1 + 0.06 * Math.pow(u * v, 3);
    p.setXYZ(i, x * flare, height(x, z), z * flare);
    uv.setXY(i, x * 1.2, z * 1.2);
  }
  geo.computeVertexNormals();
  const top = roofTexture().clone();
  top.wrapS = top.wrapT = THREE.RepeatWrapping;
  top.needsUpdate = true;
  g.add(mesh(geo, toon('#ffffff', { map: top }), { outlineWidth: 0.04 }));
  const under = mesh(geo, toon('#4a2a2a', { side: THREE.BackSide }), { noOutline: true });
  under.position.y = -0.06;
  g.add(under);

  // 처마 테두리 (서까래 끝)
  const edge: THREE.Vector3[] = [];
  const N = 80;
  const perim = (t: number): [number, number] => {
    const s = t * 4;
    if (s < 1) return [-X + s * 2 * X, Z];
    if (s < 2) return [X, Z - (s - 1) * 2 * Z];
    if (s < 3) return [X - (s - 2) * 2 * X, -Z];
    return [-X, -Z + (s - 3) * 2 * Z];
  };
  for (let i = 0; i <= N; i++) {
    const [x, z] = perim(i / N);
    const u = Math.abs(x) / X, v = Math.abs(z) / Z;
    const flare = 1 + 0.06 * Math.pow(u * v, 3);
    edge.push(new THREE.Vector3(x * flare, height(x * 0.999, z * 0.999) - 0.05, z * flare));
  }
  const edgeCurve = new THREE.CatmullRomCurve3(edge, true);
  g.add(mesh(new THREE.TubeGeometry(edgeCurve, 200, 0.07, 6, true), toon('#2d5a52'), { outlineWidth: 0.02 }));
  g.add(mesh(new THREE.TubeGeometry(edgeCurve, 200, 0.035, 6, true), toon('#efe5cf'), { pos: [0, -0.08, 0], noOutline: true }));

  // 용마루
  if (L > 0) {
    g.add(mesh(new THREE.BoxGeometry(L * 2 + 0.3, 0.22, 0.3), toon('#2f2a3e'), { pos: [0, H + 0.08, 0], outlineWidth: 0.03 }));
    g.add(mesh(new THREE.BoxGeometry(L * 2 + 0.32, 0.06, 0.32), toon('#e8e2d6'), { pos: [0, H - 0.02, 0], noOutline: true }));
    for (const s of [-1, 1]) {
      const cap = mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.42, 10), toon('#2f2a3e'), { pos: [s * (L + 0.1), H + 0.24, 0], rot: [0, 0, s * 0.35] });
      g.add(cap);
    }
  }
  // 내림마루 (네 귀)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const s = i / 10;
      const x = sx * (L + s * (X - L) * 0.98), z = sz * s * Z * 0.98;
      const u = Math.abs(x) / X, v = Math.abs(z) / Z;
      const flare = 1 + 0.06 * Math.pow(u * v, 3);
      pts.push(new THREE.Vector3(x * flare, height(x, z) + 0.07, z * flare));
    }
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.08, 6), toon('#2f2a3e'), { outlineWidth: 0.02 }));
  }
  return g;
}

/** 붉은 초롱 (홍사초롱) */
export function buildLantern(scale = 1, color = '#d8432e'): THREE.Group {
  const g = new THREE.Group();
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    prof.push(new THREE.Vector2(0.03 + Math.sin(t * Math.PI) * 0.15, -0.2 + t * 0.4));
  }
  const body = mesh(new THREE.LatheGeometry(prof, 24), toon(color, { emissive: color, emissiveIntensity: 1.1 }));
  g.add(body);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    // 살대
    const rib = new THREE.TorusGeometry(0.2, 0.004, 4, 24, Math.PI);
    g.add(mesh(rib, toon('#5a1a14'), { rot: [0, a, Math.PI / 2], scale: [1, 0.8, 1], noOutline: true }));
  }
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.05, 16), toon('#2a3f7a'), { pos: [0, 0.21, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.04, 16), toon('#2a3f7a'), { pos: [0, -0.21, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), toon('#d9b44a'), { pos: [0, 0.32, 0] }));
  // 술
  g.add(mesh(new THREE.ConeGeometry(0.03, 0.14, 10), toon('#d8432e'), { pos: [0, -0.3, 0], rot: [Math.PI, 0, 0] }));
  outlineAll(g, 0.008);
  g.scale.setScalar(scale);
  g.userData.lantern = body;
  return g;
}

/** 석등 */
export function buildStoneLantern(): THREE.Group {
  const g = new THREE.Group();
  const st = toon(STONE);
  g.add(mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 8), st, { pos: [0, 0.08, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.9, 8), st, { pos: [0, 0.6, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.12, 8), st, { pos: [0, 1.08, 0] }));
  g.add(mesh(new THREE.BoxGeometry(0.34, 0.32, 0.34), toon('#ffcf7a', { emissive: '#ff9a3a', emissiveIntensity: 1.3 }), { pos: [0, 1.3, 0] }));
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.add(mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), st, { pos: [x * 0.17, 1.3, z * 0.17] }));
  g.add(mesh(new THREE.ConeGeometry(0.36, 0.24, 8), st, { pos: [0, 1.58, 0], rot: [0, Math.PI / 8, 0] }));
  g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), st, { pos: [0, 1.74, 0] }));
  outlineAll(g, 0.012);
  return g;
}

export interface HallOpts { bays: number; bayW: number; depth: number; colH: number; roofH: number; plaque?: string; open?: boolean; base?: number }

/** 전각 (기단·기둥·문살·단청·지붕) */
export function buildHall(o: HallOpts): THREE.Group {
  const g = new THREE.Group();
  const W = o.bays * o.bayW;
  const D = o.depth;
  const baseH = o.base ?? 0.6;
  // 기단
  g.add(mesh(new THREE.BoxGeometry(W + 1.2, baseH, D + 1.2), toon(STONE), { pos: [0, baseH / 2, 0], outlineWidth: 0.02 }));
  g.add(mesh(new THREE.BoxGeometry(W + 1.3, 0.08, D + 1.3), toon(shade(STONE, 0.08)), { pos: [0, baseH, 0], noOutline: true }));
  // 계단
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(o.bayW * 0.9, baseH / 3, 0.35), toon(shade(STONE, 0.04 * i)), { pos: [0, (baseH / 3) * (i + 0.5), D / 2 + 0.6 + 0.35 * (2.5 - i)], outlineWidth: 0.015 }));
  const y0 = baseH;
  const colMat = toon(RED);
  const cols: number[] = [];
  for (let i = 0; i <= o.bays; i++) cols.push(-W / 2 + i * o.bayW);
  for (const z of [D / 2, -D / 2]) for (const x of cols) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, o.colH, 12), colMat, { pos: [x, y0 + o.colH / 2, z], outlineWidth: 0.015 }));
  for (const x of [-W / 2, W / 2]) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, o.colH, 12), colMat, { pos: [x, y0 + o.colH / 2, 0], outlineWidth: 0.015 }));
  // 창호 / 벽
  const lat = latticeTexture();
  for (let i = 0; i < o.bays; i++) {
    const cx = cols[i] + o.bayW / 2;
    if (o.open && i === Math.floor(o.bays / 2)) {
      // 열린 문 — 안쪽 불빛
      g.add(mesh(new THREE.PlaneGeometry(o.bayW - 0.3, o.colH - 0.4), toon('#e8a46a', { emissive: '#c8702a', emissiveIntensity: 0.55 }), { pos: [cx, y0 + (o.colH - 0.4) / 2, -D / 2 + 0.2], noOutline: true }));
      for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry((o.bayW - 0.3) / 2, o.colH - 0.4, 0.06), toon(RED), { pos: [cx + s * (o.bayW / 2 - 0.1), y0 + (o.colH - 0.4) / 2, D / 2 - 0.25], rot: [0, s * 1.2, 0] }));
      continue;
    }
    const panel = mesh(new THREE.PlaneGeometry(o.bayW - 0.3, o.colH - 0.5), toon('#ffffff', { map: lat, emissive: '#ffb066', emissiveIntensity: 0.55 }), { pos: [cx, y0 + (o.colH - 0.5) / 2 + 0.1, D / 2 - 0.02], noOutline: true });
    g.add(panel);
  }
  g.add(mesh(new THREE.BoxGeometry(W, o.colH, 0.1), toon('#e9dfcc'), { pos: [0, y0 + o.colH / 2, -D / 2 + 0.05], noOutline: true }));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.1, o.colH, D), toon('#e9dfcc'), { pos: [s * W / 2, y0 + o.colH / 2, 0], noOutline: true }));
  // 창방 (단청 보)
  const dc = dancheongTexture().clone();
  dc.wrapS = THREE.RepeatWrapping;
  dc.repeat.set(o.bays * 1.2, 1);
  dc.needsUpdate = true;
  const beamMat = toon('#ffffff', { map: dc });
  for (const z of [D / 2 + 0.04, -D / 2 - 0.04]) g.add(mesh(new THREE.BoxGeometry(W + 0.4, 0.34, 0.24), beamMat, { pos: [0, y0 + o.colH + 0.12, z], outlineWidth: 0.015 }));
  for (const x of [-W / 2 - 0.04, W / 2 + 0.04]) g.add(mesh(new THREE.BoxGeometry(0.24, 0.34, D + 0.4), beamMat, { pos: [x, y0 + o.colH + 0.12, 0], outlineWidth: 0.015 }));
  // 공포 (포작)
  for (const x of cols) for (const z of [D / 2 + 0.1, -D / 2 - 0.1]) {
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.14, 0.3), toon('#2f7a6a'), { pos: [x, y0 + o.colH + 0.36, z], outlineWidth: 0.01 }));
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.2), toon('#c23b2e'), { pos: [x, y0 + o.colH + 0.48, z], outlineWidth: 0.01 }));
  }
  // 지붕
  const roof = buildRoof(W / 2 + 1.3, D / 2 + 1.25, o.roofH, 0.7);
  roof.position.y = y0 + o.colH + 0.5;
  g.add(roof);
  // 현판
  if (o.plaque) {
    const pl = mesh(new THREE.BoxGeometry(1.4, 0.7, 0.08), toon('#ffffff', { map: plaqueTexture(o.plaque) }), { pos: [0, y0 + o.colH + 0.75, D / 2 + 0.35], rot: [-0.12, 0, 0] });
    g.add(pl);
    g.add(mesh(new THREE.BoxGeometry(1.52, 0.82, 0.06), toon('#2f7a6a'), { pos: [0, y0 + o.colH + 0.75, D / 2 + 0.31], rot: [-0.12, 0, 0] }));
  }
  outlineAll(g, 0.015);
  return g;
}

/** 솟을삼문 (저승 관문) */
export function buildGate(): THREE.Group {
  const g = new THREE.Group();
  const mid = buildHall({ bays: 1, bayW: 3.2, depth: 1.6, colH: 3.4, roofH: 1.4, plaque: '冥府', open: true, base: 0.3 });
  g.add(mid);
  for (const s of [-1, 1]) {
    const side = buildHall({ bays: 1, bayW: 2.4, depth: 1.4, colH: 2.6, roofH: 1.1, base: 0.3 });
    side.position.set(s * 3.1, 0, -0.1);
    g.add(side);
  }
  // 담장
  for (const s of [-1, 1]) {
    const wall = new THREE.Group();
    wall.add(mesh(new THREE.BoxGeometry(9, 2.1, 0.5), toon('#c9bba8'), { pos: [0, 1.05, 0], outlineWidth: 0.015 }));
    wall.add(mesh(new THREE.BoxGeometry(9, 0.6, 0.52), toon('#7a5a5a'), { pos: [0, 0.3, 0], noOutline: true }));
    const r = buildRoof(4.6, 0.55, 0.35, 0.15, 30, 6);
    r.position.y = 2.1;
    wall.add(r);
    wall.position.set(s * 9.1, 0, -0.4);
    outlineAll(wall, 0.015);
    g.add(wall);
  }
  return g;
}

/** 저승 접수창구 (플레이어 시점의 창구·책상) */
export function buildBooth(): { group: THREE.Group; stamp: THREE.Group; bell: THREE.Object3D; upper: THREE.Group } {
  const g = new THREE.Group();
  const wood = woodTexture('#6e4128', 4);
  const woodDark = woodTexture('#4a2a1a', 8);
  const counterZ = 0.46;
  // 카운터
  g.add(mesh(new THREE.BoxGeometry(2.4, 0.98, 0.5), toon('#ffffff', { map: wood }), { pos: [0, 0.49, counterZ], outlineWidth: 0.01 }));
  g.add(mesh(new THREE.BoxGeometry(2.55, 0.07, 0.72), toon('#ffffff', { map: woodDark }), { pos: [0, 1.0, counterZ + 0.08], outlineWidth: 0.01 }));
  // 카운터 앞판 문양 (망자 쪽)
  for (let i = -2; i <= 2; i++) g.add(mesh(new THREE.BoxGeometry(0.38, 0.6, 0.02), toon('#5a3420'), { pos: [i * 0.46, 0.5, counterZ - 0.26], noOutline: true }));
  const upper = new THREE.Group();
  upper.name = 'boothUpper';
  g.add(upper);
  // 창구 기둥과 인방
  for (const s of [-1, 1]) upper.add(mesh(new THREE.BoxGeometry(0.16, 2.6, 0.16), toon('#ffffff', { map: woodDark }), { pos: [s * 1.2, 1.3, counterZ + 0.2], outlineWidth: 0.01 }));
  upper.add(mesh(new THREE.BoxGeometry(2.6, 0.2, 0.2), toon('#ffffff', { map: woodDark }), { pos: [0, 2.45, counterZ + 0.2], outlineWidth: 0.01 }));
  const dc = dancheongTexture().clone();
  dc.wrapS = THREE.RepeatWrapping; dc.repeat.set(2, 1); dc.needsUpdate = true;
  upper.add(mesh(new THREE.BoxGeometry(2.6, 0.18, 0.03), toon('#ffffff', { map: dc }), { pos: [0, 2.32, counterZ + 0.31], noOutline: true }));
  // 작은 처마
  const eave = buildRoof(1.7, 0.5, 0.35, 0.3, 30, 10);
  eave.position.set(0, 2.55, counterZ + 0.25);
  upper.add(eave);
  // 접수 현판
  upper.add(mesh(new THREE.BoxGeometry(0.62, 0.26, 0.04), toon('#ffffff', { map: plaqueTexture('接受處', '#2a2238', '#e8c45a') }), { pos: [0, 2.2, counterZ + 0.34], rot: [-0.1, 0, 0] }));

  // ── 책상 위 소품 (카메라 쪽)
  const topY = 1.035;
  // 장부
  const ledger = new THREE.Group();
  ledger.add(mesh(new THREE.BoxGeometry(0.62, 0.025, 0.42), toon('#5a2a22'), { pos: [0, 0, 0] }));
  ledger.add(mesh(new THREE.PlaneGeometry(0.58, 0.39), toon('#ffffff', { map: ledgerTexture() }), { pos: [0, 0.014, 0], rot: [-Math.PI / 2, 0, 0], noOutline: true }));
  ledger.position.set(-0.55, topY + 0.012, counterZ + 0.22);
  ledger.rotation.y = 0.18;
  g.add(ledger);
  // 한지 서류 더미
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(0.3, 0.012, 0.4), toon('#ffffff', { map: hanjiTexture() }), { pos: [0.95, topY + 0.008 + i * 0.013, counterZ + 0.18], rot: [0, 0.1 * i - 0.1, 0] }));
  // 벼루
  g.add(mesh(new THREE.BoxGeometry(0.16, 0.035, 0.22), toon('#1e1a22'), { pos: [-0.05, topY + 0.018, counterZ + 0.3] }));
  g.add(mesh(new THREE.BoxGeometry(0.11, 0.01, 0.06), toon('#0a080c'), { pos: [-0.05, topY + 0.037, counterZ + 0.24], noOutline: true }));
  // 붓통 + 붓
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 14), toon('#3a6a5a'), { pos: [-1.0, topY + 0.08, counterZ + 0.12] }));
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    b.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), toon('#c9a86a')));
    b.add(mesh(new THREE.ConeGeometry(0.014, 0.05, 8), toon('#1a1418'), { pos: [0, 0.15, 0], rot: [Math.PI, 0, 0] }));
    b.position.set(-1.0 + (i - 1) * 0.02, topY + 0.24, counterZ + 0.12);
    b.rotation.z = (i - 1) * 0.2;
    g.add(b);
  }
  // 도장
  const stamp = new THREE.Group();
  stamp.add(mesh(new THREE.BoxGeometry(0.12, 0.05, 0.12), toon('#b3261e'), { pos: [0, 0.025, 0] }));
  stamp.add(mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.12, 12), toon('#6a3a22'), { pos: [0, 0.1, 0] }));
  stamp.add(mesh(new THREE.SphereGeometry(0.05, 14, 10), toon('#6a3a22'), { pos: [0, 0.18, 0] }));
  stamp.position.set(0.55, topY, counterZ + 0.3);
  g.add(stamp);
  // 인주
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), toon('#c9b26a'), { pos: [0.72, topY + 0.015, counterZ + 0.36] }));
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 16), toon('#b3261e'), { pos: [0.72, topY + 0.032, counterZ + 0.36], noOutline: true }));
  // 호출 종
  const bell = new THREE.Group();
  bell.add(mesh(new THREE.SphereGeometry(0.06, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#d9b44a', { emissive: '#3a2a08' })));
  bell.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.012, 16), toon('#5a3a22'), { pos: [0, -0.006, 0] }));
  bell.position.set(0.25, topY + 0.01, counterZ + 0.12);
  g.add(bell);

  outlineAll(g, 0.006);
  return { group: g, stamp, bell, upper };
}

/** 염라대왕 집무석 (일월오봉도 병풍) */
export function buildThrone(irwol: THREE.Texture): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(3.2, 0.4, 2.2), toon('#5a2a2a'), { pos: [0, 0.2, 0] }));
  g.add(mesh(new THREE.BoxGeometry(3.3, 0.06, 2.3), toon('#d9b44a'), { pos: [0, 0.41, 0], noOutline: true }));
  // 병풍
  const panels = 5;
  for (let i = 0; i < panels; i++) {
    const t = irwol.clone();
    t.repeat.set(1 / panels, 1);
    t.offset.set(i / panels, 0);
    t.needsUpdate = true;
    const a = (i - 2) * 0.18;
    const p = mesh(new THREE.BoxGeometry(0.7, 2.2, 0.04), toon('#ffffff', { map: t }), { pos: [(i - 2) * 0.69, 1.5, -0.95 + Math.abs(i - 2) * 0.12], rot: [0, -a, 0] });
    g.add(p);
    g.add(mesh(new THREE.BoxGeometry(0.74, 2.28, 0.03), toon('#3a1a14'), { pos: [(i - 2) * 0.69, 1.5, -0.97 + Math.abs(i - 2) * 0.12], rot: [0, -a, 0], noOutline: true }));
  }
  // 집무 책상
  g.add(mesh(new THREE.BoxGeometry(1.8, 0.62, 0.7), toon('#ffffff', { map: woodTexture('#5a2a1a', 11) }), { pos: [0, 0.71, 0.55] }));
  g.add(mesh(new THREE.BoxGeometry(1.9, 0.05, 0.78), toon('#3a1a10'), { pos: [0, 1.04, 0.55] }));
  // 책상 위 서류 탑 (블랙코미디)
  for (let i = 0; i < 9; i++) g.add(mesh(new THREE.BoxGeometry(0.34, 0.04, 0.26), toon(i % 3 ? '#efe5cf' : '#e5d6b6'), { pos: [-0.6 + Math.sin(i) * 0.02, 1.08 + i * 0.042, 0.55], rot: [0, Math.sin(i * 2) * 0.1, 0] }));
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 12), toon('#efe5cf'), { pos: [0.55, 1.12, 0.6] }));
  outlineAll(g, 0.01);
  return g;
}

/** 수채화 매화나무 */
export function buildBlossomTree(seed = 1): THREE.Group {
  const g = new THREE.Group();
  const bark = toon('#3a2a30');
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.2, 1.2, 0), new THREE.Vector3(-0.3, 2.2, 0.1), new THREE.Vector3(0.1, 3.2, 0)];
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.16, 8), bark));
  const petals = [toon('#f2b8c6', { emissive: '#5a2a3a', emissiveIntensity: 0.3 }), toon('#f8d4dc', { emissive: '#5a2a3a', emissiveIntensity: 0.3 }), toon('#e89aae')];
  let s = seed * 9301;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let b = 0; b < 5; b++) {
    const from = pts[1 + (b % 3)].clone();
    const to = from.clone().add(new THREE.Vector3((rnd() - 0.5) * 3, 0.6 + rnd() * 1.2, (rnd() - 0.5) * 1.5));
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 0.3, 0)), to]), 10, 0.06, 6), bark));
    for (let k = 0; k < 7; k++) {
      const c = to.clone().add(new THREE.Vector3((rnd() - 0.5) * 1.2, (rnd() - 0.4) * 0.8, (rnd() - 0.5) * 1.0));
      g.add(mesh(new THREE.IcosahedronGeometry(0.35 + rnd() * 0.3, 1), petals[k % 3], { pos: [c.x, c.y, c.z] }));
    }
  }
  outlineAll(g, 0.02);
  return g;
}
