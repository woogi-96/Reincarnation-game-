import * as THREE from 'three';
import { buildBlossomTree, buildBooth, buildLantern, buildRoof, buildStoneLantern } from './architecture';
import { mesh, outlineAll, shade, toon } from './materials';
import { canvas, fabricTexture, hanjiTexture, irworobongdoTexture, latticeTexture, plaqueTexture, rng, softSprite, tex, woodTexture } from './textures';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ───────────────────────── 공통 ─────────────────────────
function signTexture(text: string, bg: string, fg: string, w = 512, h = 160, font = 64): THREE.CanvasTexture {
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.fillStyle = fg;
  ctx.font = `800 ${font}px "Noto Sans KR", "Nanum Myeongjo", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 4);
  return tex(c);
}

function windowTexture(seed: number): THREE.CanvasTexture {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#3a3048';
  ctx.fillRect(0, 0, 256, 256);
  const r = rng(seed);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
    const lit = r() < 0.7;
    const g = ctx.createLinearGradient(0, 0, 0, 100);
    g.addColorStop(0, lit ? '#ffe2a0' : '#4a4060');
    g.addColorStop(1, lit ? '#f0a860' : '#2a2438');
    ctx.fillStyle = g;
    ctx.fillRect(24 + x * 116, 24 + y * 116, 92, 92);
    ctx.fillStyle = 'rgba(40,20,20,0.6)';
    ctx.fillRect(68 + x * 116, 24 + y * 116, 4, 92);
  }
  return tex(c, { repeat: [1, 1] });
}

/** 현대 소형 건물 (이승) */
function building(w: number, d: number, h: number, wall: string, sign?: { text: string; bg: string; fg: string }, seed = 1, roofKind: 'flat' | 'hanok' = 'flat'): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(w, h, d), toon(wall), { pos: [0, h / 2, 0], outlineWidth: 0.02 }));
  const wt = windowTexture(seed);
  wt.wrapS = THREE.RepeatWrapping;
  wt.repeat.set(Math.max(1, Math.round(w / 1.6)), Math.max(1, Math.round((h - 1.4) / 1.6)));
  wt.needsUpdate = true;
  if (h > 2.6) g.add(mesh(new THREE.PlaneGeometry(w - 0.4, h - 1.8), toon('#ffffff', { map: wt, emissive: '#ffb066', emissiveIntensity: 0.35 }), { pos: [0, (h + 1.4) / 2, d / 2 + 0.01], noOutline: true }));
  // 1층 유리문/쇼윈도
  g.add(mesh(new THREE.PlaneGeometry(w * 0.7, 1.3), toon('#ffe6b0', { emissive: '#ffb066', emissiveIntensity: 0.7 }), { pos: [0, 0.75, d / 2 + 0.012], noOutline: true }));
  g.add(mesh(new THREE.BoxGeometry(0.06, 1.3, 0.04), toon('#3a2a2a'), { pos: [0, 0.75, d / 2 + 0.03], noOutline: true }));
  if (sign) g.add(mesh(new THREE.BoxGeometry(Math.min(w - 0.2, 3.2), 0.6, 0.12), toon('#ffffff', { map: signTexture(sign.text, sign.bg, sign.fg), emissive: sign.bg, emissiveIntensity: 0.25 }), { pos: [0, 1.75, d / 2 + 0.08] }));
  if (roofKind === 'hanok') {
    const r = buildRoof(w / 2 + 0.6, d / 2 + 0.6, 1.0, 0.35, 30, 14);
    r.position.y = h;
    g.add(r);
  } else {
    g.add(mesh(new THREE.BoxGeometry(w + 0.2, 0.18, d + 0.2), toon(shade(wall, -0.12)), { pos: [0, h + 0.09, 0] }));
  }
  outlineAll(g, 0.015);
  return g;
}

function streetLamp(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.2, 8), toon('#3a3a48'), { pos: [0, 1.6, 0] }));
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), toon('#3a3a48'), { pos: [0.22, 3.15, 0] }));
  g.add(mesh(new THREE.SphereGeometry(0.16, 14, 10), toon('#fff0c8', { emissive: '#ffd080', emissiveIntensity: 1.4 }), { pos: [0.45, 3.0, 0] }));
  outlineAll(g, 0.01);
  return g;
}

// ───────────────────────── 이승 마을 ─────────────────────────
export function buildIseung(): { group: THREE.Group; lights: THREE.PointLight[]; portal: THREE.Group } {
  const g = new THREE.Group();
  const lights: THREE.PointLight[] = [];
  // 아스팔트 길 + 보도
  const roadC = canvas(512, 512);
  roadC[1].fillStyle = '#3a3442'; roadC[1].fillRect(0, 0, 512, 512);
  const rr = rng(3);
  for (let i = 0; i < 2000; i++) { roadC[1].fillStyle = `rgba(255,255,255,${rr() * 0.05})`; roadC[1].fillRect(rr() * 512, rr() * 512, 2, 2); }
  roadC[1].fillStyle = '#e8d8a0'; for (let x = 0; x < 512; x += 128) roadC[1].fillRect(x + 20, 250, 70, 10);
  const road = tex(roadC[0], { repeat: [4, 1] });
  g.add(mesh(new THREE.PlaneGeometry(40, 3.4), toon('#ffffff', { map: road }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.005, 0.2], noOutline: true }));
  const walkC = canvas(256, 256);
  walkC[1].fillStyle = '#8a7e96'; walkC[1].fillRect(0, 0, 256, 256);
  walkC[1].strokeStyle = '#6a6078'; walkC[1].lineWidth = 3;
  for (let i = 0; i <= 256; i += 64) { walkC[1].beginPath(); walkC[1].moveTo(i, 0); walkC[1].lineTo(i, 256); walkC[1].stroke(); walkC[1].beginPath(); walkC[1].moveTo(0, i); walkC[1].lineTo(256, i); walkC[1].stroke(); }
  const walk = tex(walkC[0], { repeat: [30, 12] });
  g.add(mesh(new THREE.PlaneGeometry(60, 24), toon('#ffffff', { map: walk }), { rot: [-Math.PI / 2, 0, 0], noOutline: true }));

  // 건물들 (북쪽 -z 줄, 남쪽 +z 줄)
  const north: [number, number, number, string, { text: string; bg: string; fg: string } | undefined, 'flat' | 'hanok'][] = [
    [-7.0, 3.6, 3.2, '#c9b8a8', { text: '24시 행복마트', bg: '#2f7f78', fg: '#fff6e0' }, 'flat'],
    [-2.6, 3.0, 3.8, '#b8a8c0', { text: '행복빌라 B01', bg: '#5a4a6a', fg: '#f6ead2' }, 'flat'],
    [1.4, 3.0, 4.6, '#a8b0c0', undefined, 'flat'],
    [5.8, 4.2, 2.6, '#e2d4bc', { text: '해맑은 경로당', bg: '#8e2f26', fg: '#f1cf6a' }, 'hanok'],
  ];
  north.forEach(([x, w, h, c, sign, roof], i) => {
    const b = building(w, 3.2, h, c, sign, i + 1, roof);
    b.position.set(x, 0, -5.2);
    g.add(b);
  });
  const south: [number, number, number, string, { text: string; bg: string; fg: string } | undefined, 'flat' | 'hanok'][] = [
    [-6.4, 4.0, 3.0, '#f0d8b0', { text: '햇살 보육원', bg: '#e0904a', fg: '#fffaf0' }, 'flat'],
    [-1.6, 3.2, 5.4, '#9aa0b8', { text: '(주)태식산업', bg: '#2a2f3a', fg: '#e8c45a' }, 'flat'],
    [2.6, 3.0, 3.4, '#e8c8a0', { text: '할매국밥', bg: '#8e2f26', fg: '#fff6e0' }, 'hanok'],
    [6.6, 3.6, 6.2, '#8a9ab0', { text: '한빛상사', bg: '#3a5a8a', fg: '#ffffff' }, 'flat'],
  ];
  south.forEach(([x, w, h, c, sign, roof], i) => {
    const b = building(w, 3.2, h, c, sign, i + 9, roof);
    b.position.set(x, 0, 5.6);
    b.rotation.y = Math.PI;
    g.add(b);
  });
  // 가로등 + 빛
  [-9, -3, 3, 9].forEach((x, i) => {
    const l = streetLamp();
    l.position.set(x, 0, i % 2 ? 2.2 : -2.2);
    l.rotation.y = i % 2 ? Math.PI : 0;
    g.add(l);
    const pl = new THREE.PointLight('#ffcf8a', 5, 7, 1.5);
    pl.position.set(x + (i % 2 ? -0.45 : 0.45), 2.9, i % 2 ? 2.2 : -2.2);
    g.add(pl);
    lights.push(pl);
  });
  // 버스 정류장 벤치, 자판기, 화분, 전봇대 전선
  g.add(mesh(new THREE.BoxGeometry(1.6, 0.1, 0.5), toon('#6a4a2a'), { pos: [6.6, 0.45, 3.2] }));
  for (const s of [-0.7, 0.7]) g.add(mesh(new THREE.BoxGeometry(0.08, 0.45, 0.45), toon('#3a3a48'), { pos: [6.6 + s, 0.22, 3.2] }));
  g.add(mesh(new THREE.BoxGeometry(0.8, 1.7, 0.6), toon('#c23b2e', { emissive: '#5a1a14', emissiveIntensity: 0.4 }), { pos: [-3.9, 0.85, -3.3] }));
  g.add(mesh(new THREE.PlaneGeometry(0.6, 0.8), toon('#e8f4ff', { emissive: '#a0c0ff', emissiveIntensity: 0.6 }), { pos: [-3.9, 1.1, -2.99], noOutline: true }));
  const tree = buildBlossomTree(5);
  tree.scale.setScalar(0.7);
  tree.position.set(-0.6, 0, 3.6);
  g.add(tree);
  // 강변 (동쪽 끝) — 물결 + 난간
  const water = mesh(new THREE.PlaneGeometry(10, 24), toon('#4a6aa8', { emissive: '#1a2a5a', emissiveIntensity: 0.5 }), { rot: [-Math.PI / 2, 0, 0], pos: [16.6, -0.05, 0], noOutline: true });
  water.name = 'river';
  g.add(water);
  for (let k = -3; k <= 3; k++) g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), toon('#c9c2b8'), { pos: [11.7, 0.5, k * 1.2] }));
  g.add(mesh(new THREE.BoxGeometry(0.08, 0.08, 8), toon('#c9c2b8'), { pos: [11.7, 1.0, 0] }));
  const fl = mesh(new THREE.SphereGeometry(0.18, 10, 8), toon('#f2f0e0'), { pos: [11.5, 1.1, -1.8] });
  g.add(fl);
  const rl = streetLamp();
  rl.position.set(11.0, 0, 3.0);
  rl.rotation.y = Math.PI;
  g.add(rl);
  const rpl = new THREE.PointLight('#ffd8a0', 7, 9, 1.4);
  rpl.position.set(10.4, 2.8, 0.4);
  g.add(rpl);
  lights.push(rpl);
  // 저승 문 (서쪽 끝)
  const portal = new THREE.Group();
  const ring = mesh(new THREE.TorusGeometry(1.25, 0.12, 12, 40), toon('#b9a6ff', { emissive: '#7a5aff', emissiveIntensity: 1.2 }));
  ring.position.y = 1.4;
  portal.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.2, 40), new THREE.MeshBasicMaterial({ color: '#5a3a9a', transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
  disc.position.y = 1.4;
  portal.add(disc);
  for (let i = 0; i < 2; i++) { const l = buildStoneLantern(); l.position.set(i ? 1.7 : -1.7, 0, 0); l.scale.setScalar(0.8); portal.add(l); }
  portal.position.set(-11.2, 0, 0.2);
  portal.rotation.y = Math.PI / 2;
  g.add(portal);
  const pl = new THREE.PointLight('#a080ff', 6, 6, 1.4);
  pl.position.set(-10.6, 1.6, 0.2);
  g.add(pl);
  // 먼 도시 실루엣
  const [cc, cx] = canvas(2048, 256);
  const cr = rng(8);
  cx.fillStyle = 'rgba(60,40,90,0)'; cx.fillRect(0, 0, 2048, 256);
  for (let x = 0; x < 2048;) {
    const w = 40 + cr() * 90, h = 60 + cr() * 170;
    cx.fillStyle = '#3a2c58';
    cx.fillRect(x, 256 - h, w, h);
    cx.fillStyle = 'rgba(255,210,140,0.7)';
    for (let k = 0; k < h / 18; k++) if (cr() < 0.35) cx.fillRect(x + 6 + cr() * (w - 14), 256 - h + 8 + k * 16, 5, 7);
    x += w + 4;
  }
  const city = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 12, 48, 1, true), new THREE.MeshBasicMaterial({ map: tex(cc), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  city.position.y = 5;
  g.add(city);
  return { group: g, lights, portal };
}

// ───────────────────────── 재판장 ─────────────────────────
export function buildCourt(): { group: THREE.Group; stamp: THREE.Group; floorY: number } {
  const g = new THREE.Group();
  const floorT = woodTexture('#7a5236', 21).clone();
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  floorT.repeat.set(6, 5);
  floorT.needsUpdate = true;
  g.add(mesh(new THREE.PlaneGeometry(13, 11), toon('#ffffff', { map: floorT }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, -0.5], noOutline: true }));
  // 중앙 붉은 깔개
  g.add(mesh(new THREE.PlaneGeometry(2.6, 6), toon('#8e2f26', { map: fabricTexture('#8e2f26', 'cloud', 'rgba(232,196,90,0.3)') }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.02, -2.4], noOutline: true }));
  // 뒷벽 + 옆벽 (앞은 열린 구도)
  const lat = latticeTexture();
  g.add(mesh(new THREE.BoxGeometry(13, 4.2, 0.3), toon('#e9dfcc'), { pos: [0, 2.1, -6], noOutline: true }));
  for (let i = 0; i < 6; i++) g.add(mesh(new THREE.PlaneGeometry(1.6, 2.6), toon('#ffffff', { map: lat, emissive: '#ffb066', emissiveIntensity: 0.4 }), { pos: [-5.2 + i * 2.08, 1.8, -5.84], noOutline: true }));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.3, 4.2, 11), toon('#e2d6c0'), { pos: [s * 6.5, 2.1, -0.5], noOutline: true }));
  // 기둥 + 들보
  for (const x of [-6.2, -3.1, 3.1, 6.2]) g.add(mesh(new THREE.CylinderGeometry(0.2, 0.22, 4.2, 14), toon('#8e2f26'), { pos: [x, 2.1, -5.6] }));
  g.add(mesh(new THREE.BoxGeometry(13, 0.4, 0.4), toon('#2f7a6a'), { pos: [0, 4.1, -5.6] }));
  // 일월오봉도 큰 병풍
  const irwol = irworobongdoTexture();
  g.add(mesh(new THREE.BoxGeometry(4.6, 2.4, 0.08), toon('#ffffff', { map: irwol }), { pos: [0, 2.1, -5.7] }));
  g.add(mesh(new THREE.BoxGeometry(4.8, 2.6, 0.06), toon('#3a1a14'), { pos: [0, 2.1, -5.74], noOutline: true }));
  // 현판
  g.add(mesh(new THREE.BoxGeometry(2.2, 0.6, 0.1), toon('#ffffff', { map: plaqueTexture('公正堂', '#2a2238', '#e8c45a') }), { pos: [0, 3.65, -5.5] }));
  // 판결대 (창구 카운터 재사용)
  const booth = buildBooth();
  booth.upper.visible = false;
  g.add(booth.group);
  // 기본 등불 2개
  for (const s of [-1, 1]) {
    const l = buildLantern(1.0);
    l.position.set(s * 2.0, 3.0, -4.6);
    g.add(l);
  }
  const lt = new THREE.PointLight('#ffc890', 6, 12, 1.3);
  lt.position.set(0, 3.2, -1.5);
  g.add(lt);
  const lt2 = new THREE.PointLight('#ffd8b0', 3, 8, 1.3);
  lt2.position.set(0, 2.4, 2.4);
  g.add(lt2);
  // 입구 표시 (앞쪽)
  const door = mesh(new THREE.PlaneGeometry(2.0, 0.08), new THREE.MeshBasicMaterial({ color: '#e8c45a' }), { rot: [-Math.PI / 2, 0, 0], pos: [4.5, 0.03, 4.4], noOutline: true });
  g.add(door);
  outlineAll(g, 0.012);
  return { group: g, stamp: booth.stamp, floorY: 0 };
}

// ───────────────────────── 상점 ─────────────────────────
export function buildShop(): THREE.Group {
  const g = new THREE.Group();
  const floorT = woodTexture('#5a3a26', 31).clone();
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  floorT.repeat.set(5, 4);
  floorT.needsUpdate = true;
  g.add(mesh(new THREE.PlaneGeometry(11, 9), toon('#ffffff', { map: floorT }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, -0.5], noOutline: true }));
  g.add(mesh(new THREE.BoxGeometry(11, 4, 0.3), toon('#d8c8b0'), { pos: [0, 2, -5], noOutline: true }));
  for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.3, 4, 9), toon('#cfbfa6'), { pos: [s * 5.5, 2, -0.5], noOutline: true }));
  // 진열장
  const shelfWood = toon('#ffffff', { map: woodTexture('#6e4128', 4) });
  for (const x of [-3.2, 3.2]) {
    g.add(mesh(new THREE.BoxGeometry(2.6, 2.6, 0.5), shelfWood, { pos: [x, 1.3, -4.6] }));
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.BoxGeometry(2.5, 0.05, 0.55), toon('#3a2012'), { pos: [x, 0.5 + k * 0.8, -4.4], noOutline: true }));
    const r = rng(x > 0 ? 3 : 7);
    for (let k = 0; k < 9; k++) {
      const c = ['#c23b2e', '#e8c45a', '#5fae9a', '#8a6ac0', '#efe5cf'][Math.floor(r() * 5)];
      const shape = r() < 0.5 ? new THREE.SphereGeometry(0.13, 12, 10) : new THREE.CylinderGeometry(0.1, 0.13, 0.3, 12);
      g.add(mesh(shape, toon(c, { emissive: c, emissiveIntensity: 0.15 }), { pos: [x - 1 + (k % 3) * 1, 0.68 + Math.floor(k / 3) * 0.8, -4.4] }));
    }
  }
  // 계산대
  g.add(mesh(new THREE.BoxGeometry(3.4, 1.0, 0.8), toon('#ffffff', { map: woodTexture('#7a4a2e', 9) }), { pos: [0, 0.5, -2.2] }));
  g.add(mesh(new THREE.BoxGeometry(3.6, 0.08, 0.95), toon('#3a2012'), { pos: [0, 1.02, -2.2] }));
  // 주판, 구름 단지
  g.add(mesh(new THREE.BoxGeometry(0.5, 0.06, 0.3), toon('#5a3a22'), { pos: [-0.9, 1.1, -2.1] }));
  const jar = mesh(new THREE.SphereGeometry(0.28, 16, 12), toon('#f2f0ff', { emissive: '#a0a0e0', emissiveIntensity: 0.5 }), { pos: [1.0, 1.32, -2.2], scale: [1, 0.8, 1] });
  g.add(jar);
  // 간판
  g.add(mesh(new THREE.BoxGeometry(2.6, 0.7, 0.1), toon('#ffffff', { map: plaqueTexture('雲堂', '#2f5a6a', '#f1cf6a') }), { pos: [0, 3.3, -4.8] }));
  for (const s of [-1, 1]) {
    const l = buildLantern(0.9, '#e0904a');
    l.position.set(s * 1.8, 2.9, -2.6);
    g.add(l);
  }
  const lt = new THREE.PointLight('#ffd0a0', 6, 11, 1.3);
  lt.position.set(0, 3, -1);
  g.add(lt);
  outlineAll(g, 0.012);
  return g;
}

/** 저승 마당의 출입문 (상점·재판장 표시) */
export function buildDoorway(label: string, color = '#2f5a6a'): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 10), toon('#8e2f26'), { pos: [s * 0.9, 1.3, 0] }));
  g.add(mesh(new THREE.BoxGeometry(2.2, 0.18, 0.2), toon('#2f7a6a'), { pos: [0, 2.6, 0] }));
  const r = buildRoof(1.3, 0.45, 0.3, 0.25, 20, 8);
  r.position.y = 2.7;
  g.add(r);
  g.add(mesh(new THREE.BoxGeometry(1.4, 0.44, 0.08), toon('#ffffff', { map: plaqueTexture(label, color, '#f1cf6a') }), { pos: [0, 2.25, 0.12] }));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.4), new THREE.MeshBasicMaterial({ color: '#ffd8a0', transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  glow.position.y = 1.2;
  g.add(glow);
  outlineAll(g, 0.01);
  return g;
}

// ───────────────────────── 장식 아이템 모델 ─────────────────────────
export function buildItem(id: string): THREE.Group {
  const g = new THREE.Group();
  const wood = toon('#ffffff', { map: woodTexture('#7a4a2e', 4) });
  const gold = toon('#e8c45a', { emissive: '#6a4a08', emissiveIntensity: 0.6 });
  switch (id) {
    case 'desk':
      g.add(mesh(new THREE.BoxGeometry(1.3, 0.08, 0.7), wood, { pos: [0, 0.72, 0] }));
      for (const [x, z] of [[-0.58, -0.28], [0.58, -0.28], [-0.58, 0.28], [0.58, 0.28]]) g.add(mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), toon('#4a2a1a'), { pos: [x, 0.35, z] }));
      g.add(mesh(new THREE.BoxGeometry(0.3, 0.03, 0.4), toon('#efe5cf'), { pos: [-0.2, 0.78, 0] }));
      g.add(mesh(new THREE.BoxGeometry(0.1, 0.06, 0.1), toon('#b3261e'), { pos: [0.35, 0.79, 0] }));
      break;
    case 'chair':
    case 'goldchair': {
      const m = id === 'goldchair' ? gold : wood;
      g.add(mesh(new THREE.BoxGeometry(0.55, 0.08, 0.5), m, { pos: [0, 0.48, 0] }));
      g.add(mesh(new THREE.BoxGeometry(0.55, 0.7, 0.08), m, { pos: [0, 0.85, -0.22] }));
      for (const [x, z] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) g.add(mesh(new THREE.BoxGeometry(0.06, 0.48, 0.06), m, { pos: [x, 0.24, z] }));
      if (id === 'goldchair') g.add(mesh(new THREE.BoxGeometry(0.45, 0.06, 0.42), toon('#b3261e'), { pos: [0, 0.54, 0.02] }));
      break;
    }
    case 'table':
      g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 20), wood, { pos: [0, 0.38, 0] }));
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.35, 12, 1, true), toon('#5a3a22', { side: THREE.DoubleSide }), { pos: [0, 0.18, 0] }));
      g.add(mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.08, 12), toon('#e8f0e0'), { pos: [0.1, 0.45, 0] }));
      break;
    case 'bookshelf':
      g.add(mesh(new THREE.BoxGeometry(1.1, 1.8, 0.4), wood, { pos: [0, 0.9, 0] }));
      for (let k = 0; k < 4; k++) for (let b = 0; b < 6; b++) g.add(mesh(new THREE.BoxGeometry(0.13, 0.32, 0.3), toon(['#8e2f26', '#2f5a6a', '#efe5cf', '#5a4378', '#c0902a'][(k + b) % 5]), { pos: [-0.38 + b * 0.15, 0.3 + k * 0.42, 0.06], noOutline: true }));
      break;
    case 'redlantern': { const l = buildLantern(0.9); l.position.y = 1.4; g.add(l); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.6, 6), toon('#3a2a2a'), { pos: [0, 0.8, -0.05] })); break; }
    case 'moonlamp':
      g.add(mesh(new THREE.CylinderGeometry(0.04, 0.12, 1.0, 10), toon('#3a3a48'), { pos: [0, 0.5, 0] }));
      g.add(mesh(new THREE.SphereGeometry(0.3, 24, 18), toon('#f6f0ff', { emissive: '#d0c8ff', emissiveIntensity: 1.2 }), { pos: [0, 1.25, 0] }));
      break;
    case 'lotuslamp':
      g.add(mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.9, 10), gold, { pos: [0, 0.45, 0] }));
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.14, 10, 8), toon('#ffd7a0', { emissive: '#ffb050', emissiveIntensity: 1.1 }), { pos: [Math.cos(a) * 0.16, 1.0, Math.sin(a) * 0.16], scale: [0.6, 1.2, 0.4], rot: [0, -a, 0.5] })); }
      g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), toon('#fff3c0', { emissive: '#ffd060', emissiveIntensity: 1.5 }), { pos: [0, 1.0, 0] }));
      break;
    case 'cloudlamp':
      for (let k = 0; k < 5; k++) g.add(mesh(new THREE.SphereGeometry(0.2 + (k % 2) * 0.06, 14, 10), toon('#f4f2ff', { emissive: '#ffd8a0', emissiveIntensity: 0.6 }), { pos: [(k - 2) * 0.17, 1.2 + Math.sin(k) * 0.05, 0] }));
      g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), toon('#5a4a3a'), { pos: [0, 0.55, 0] }));
      break;
    case 'screen':
    case 'goldscreen': {
      const t = id === 'goldscreen' ? null : fabricTexture('#e9dcc2', 'cloud', 'rgba(90,67,120,0.35)');
      for (let k = 0; k < 6; k++) g.add(mesh(new THREE.BoxGeometry(0.42, 1.6, 0.04), id === 'goldscreen' ? gold : toon('#ffffff', { map: t }), { pos: [(k - 2.5) * 0.41, 0.85, (k % 2) * 0.12], rot: [0, (k % 2 ? 0.3 : -0.3), 0] }));
      break;
    }
    case 'scroll': {
      const [c, ctx] = canvas(128, 384);
      ctx.drawImage(hanjiTexture().image as HTMLCanvasElement, 0, 0, 128, 384);
      ctx.fillStyle = '#1a1418'; ctx.font = '900 80px "Noto Serif KR", serif'; ctx.textAlign = 'center';
      ctx.fillText('公', 64, 150); ctx.fillText('正', 64, 260);
      g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), toon('#4a2a1a'), { pos: [0, 0.7, 0] }));
      g.add(mesh(new THREE.PlaneGeometry(0.4, 1.1), toon('#ffffff', { map: tex(c), side: THREE.DoubleSide }), { pos: [0, 1.0, 0.04], noOutline: true }));
      g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), toon('#4a2a1a'), { pos: [0, 0.45, 0.04], rot: [0, 0, Math.PI / 2] }));
      break;
    }
    case 'vase':
      g.add(mesh(new THREE.LatheGeometry([0, 0.16, 0.24, 0.22, 0.12, 0.08, 0.1].map((r, i) => new THREE.Vector2(r, i * 0.12)), 20), toon('#8ec0b0'), { pos: [0, 0, 0] }));
      g.add(mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 4), toon('#3a2a2a'), { pos: [0, 0.95, 0], rot: [0, 0, 0.3] }));
      for (let k = 0; k < 5; k++) g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), toon('#f2b8c6'), { pos: [-0.1 + k * 0.04, 0.95 + k * 0.05, 0], noOutline: true }));
      break;
    case 'talisman':
      g.add(mesh(new THREE.BoxGeometry(0.12, 1.4, 0.12), toon('#8e2f26'), { pos: [0, 0.7, 0] }));
      for (let k = 0; k < 3; k++) g.add(mesh(new THREE.PlaneGeometry(0.22, 0.42), toon('#f2d86a', { side: THREE.DoubleSide }), { pos: [0, 0.6 + k * 0.32, 0.07], rot: [0, 0, (k - 1) * 0.15], noOutline: true }));
      break;
    case 'lotuspot':
      g.add(mesh(new THREE.CylinderGeometry(0.38, 0.3, 0.32, 18), toon('#5a5a6a'), { pos: [0, 0.16, 0] }));
      g.add(mesh(new THREE.CircleGeometry(0.34, 18), toon('#4a7ac0', { emissive: '#1a3a6a', emissiveIntensity: 0.4 }), { pos: [0, 0.31, 0], rot: [-Math.PI / 2, 0, 0], noOutline: true }));
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; g.add(mesh(new THREE.SphereGeometry(0.09, 10, 8), toon('#f4a8bc'), { pos: [Math.cos(a) * 0.08, 0.42, Math.sin(a) * 0.08], scale: [0.6, 1.3, 0.4], rot: [0, -a, 0.45] })); }
      g.add(mesh(new THREE.CircleGeometry(0.16, 12), toon('#5a9a5a', { side: THREE.DoubleSide }), { pos: [0.18, 0.33, 0.1], rot: [-Math.PI / 2, 0, 0], noOutline: true }));
      break;
    case 'bamboo':
      for (let k = 0; k < 5; k++) {
        const x = (k - 2) * 0.12, h = 1.6 + (k % 3) * 0.4;
        g.add(mesh(new THREE.CylinderGeometry(0.035, 0.04, h, 8), toon('#6aa05a'), { pos: [x, h / 2, (k % 2) * 0.1] }));
        for (let j = 1; j < 4; j++) g.add(mesh(new THREE.SphereGeometry(0.11, 6, 4), toon('#4f8a4a'), { pos: [x + 0.1, h * (j / 4) + 0.2, 0], scale: [1.6, 0.25, 0.6], noOutline: true }));
      }
      break;
    case 'pond':
      g.add(mesh(new THREE.TorusGeometry(0.75, 0.12, 8, 28), toon('#8a8296'), { pos: [0, 0.08, 0], rot: [-Math.PI / 2, 0, 0] }));
      g.add(mesh(new THREE.CircleGeometry(0.75, 28), toon('#3a7ab0', { emissive: '#1a3a6a', emissiveIntensity: 0.5 }), { pos: [0, 0.06, 0], rot: [-Math.PI / 2, 0, 0], noOutline: true }));
      for (const [x, z, c] of [[0.2, 0.1, '#f08a3a'], [-0.25, -0.15, '#f4f0e8']] as [number, number, string][]) g.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), toon(c), { pos: [x, 0.08, z], scale: [1.8, 0.4, 0.7], name: 'fish' }));
      break;
    case 'bridge': {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 10; k++) pts.push(V(-0.7 + k * 0.14, Math.sin((k / 10) * Math.PI) * 0.35 + 0.05, 0));
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.05, 6), toon('#9a92a6'), { pos: [0, 0, 0.22] }));
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.05, 6), toon('#9a92a6'), { pos: [0, 0, -0.22] }));
      for (let k = 0; k < 9; k++) { const p = pts[k + 1]; g.add(mesh(new THREE.BoxGeometry(0.13, 0.05, 0.46), toon('#b0a8bc'), { pos: [p.x, p.y, 0] })); }
      break;
    }
    case 'plumtree': { const t = buildBlossomTree(11); t.scale.setScalar(0.45); g.add(t); break; }
    case 'cloud':
      for (let k = 0; k < 6; k++) g.add(mesh(new THREE.SphereGeometry(0.22 + (k % 3) * 0.06, 14, 10), toon('#f6f4ff', { emissive: '#c0b8f0', emissiveIntensity: 0.5, transparent: true, opacity: 0.92 }), { pos: [(k - 2.5) * 0.18, 1.6 + Math.sin(k * 2) * 0.08, Math.cos(k) * 0.1], name: 'puff' }));
      break;
    case 'orb': {
      g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 12), toon('#5a4378'), { pos: [0, 0.25, 0] }));
      const o = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), new THREE.MeshBasicMaterial({ color: '#ffe7a8' }));
      o.position.y = 0.72;
      o.name = 'glow';
      g.add(o);
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('dot'), color: '#ffd76a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      h.position.y = 0.72; h.scale.setScalar(0.9); g.add(h);
      break;
    }
    case 'starlight': {
      const N = 60;
      const pos = new Float32Array(N * 3);
      const r = rng(17);
      for (let k = 0; k < N; k++) pos.set([(r() - 0.5) * 1.6, 1.6 + r() * 1.2, (r() - 0.5) * 1.6], k * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softSprite('dot'), color: '#bfe0ff', size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      pts.name = 'stars';
      g.add(pts);
      g.add(mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.12, 16), toon('#3a3a58'), { pos: [0, 0.06, 0] }));
      break;
    }
    case 'throne':
      g.add(mesh(new THREE.BoxGeometry(1.2, 0.2, 1.0), toon('#5a2a2a'), { pos: [0, 0.1, 0] }));
      g.add(mesh(new THREE.BoxGeometry(0.9, 0.5, 0.7), toon('#8e2f26'), { pos: [0, 0.45, 0] }));
      g.add(mesh(new THREE.BoxGeometry(1.0, 1.3, 0.12), gold, { pos: [0, 1.1, -0.3] }));
      for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.12, 0.45, 0.6), gold, { pos: [s * 0.48, 0.85, 0] }));
      g.add(mesh(new THREE.SphereGeometry(0.12, 12, 10), toon('#c23b2e', { emissive: '#5a0a08' }), { pos: [0, 1.85, -0.3] }));
      break;
    default:
      g.add(mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), wood, { pos: [0, 0.2, 0] }));
  }
  outlineAll(g, 0.006);
  return g;
}

/** 아이템 애니메이션 (등불 흔들림·구름 둥실·물고기·별빛) */
export function animateItem(g: THREE.Object3D, t: number, seed: number) {
  g.traverse((c) => {
    if (c.name === 'puff') c.position.y += Math.sin(t * 1.2 + seed + c.position.x * 3) * 0.0015;
    if (c.name === 'fish') { const a = t * 0.8 + seed + (c.position.z > 0 ? 0 : Math.PI); c.position.set(Math.cos(a) * 0.35, 0.08, Math.sin(a) * 0.35); c.rotation.y = -a; }
    if (c.name === 'stars') c.rotation.y = t * 0.1;
    if (c.name === 'glow') c.position.y = 0.72 + Math.sin(t * 2 + seed) * 0.04;
  });
}

// ───────────────────────── 사후세계 ─────────────────────────
function cloudFloor(base: string, accent: string, seed: number, size = 26): THREE.Mesh {
  const [c, ctx] = canvas(512, 512);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 512, 512);
  const r = rng(seed);
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * 512, rad = 30 + r() * 70;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, accent); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.35; ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.globalAlpha = 1;
  const t = tex(c, { repeat: [3, 3] });
  return mesh(new THREE.CircleGeometry(size, 48), toon('#ffffff', { map: t }), { rot: [-Math.PI / 2, 0, 0], noOutline: true });
}

function cloudPuff(scale = 1, color = '#f8f4ff', emissive = '#c8b8f0'): THREE.Group {
  const g = new THREE.Group();
  const m = toon(color, { emissive, emissiveIntensity: 0.45 });
  [[0, 0, 0, 1], [0.7, -0.1, 0.1, 0.75], [-0.7, -0.1, 0, 0.8], [0.3, 0.35, -0.1, 0.7], [-0.35, 0.3, 0.1, 0.65]].forEach(([x, y, z, s]) => g.add(mesh(new THREE.SphereGeometry(0.6 * s, 16, 12), m, { pos: [x, y, z], noOutline: true })));
  g.scale.setScalar(scale);
  return g;
}

function archBridge(len: number, color: string, h = 0.7): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 16; k++) pts.push(V(-len / 2 + (k / 16) * len, Math.sin((k / 16) * Math.PI) * h + 0.05, 0));
  for (const z of [-0.7, 0.7]) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(V(0, 0.45, 0)))), 30, 0.05, 6), toon('#c23b2e'), { pos: [0, 0, z] }));
  for (let k = 1; k < 16; k++) { const p = pts[k]; g.add(mesh(new THREE.BoxGeometry(len / 16 + 0.02, 0.08, 1.4), toon(color), { pos: [p.x, p.y, 0] })); }
  for (let k = 2; k < 16; k += 3) for (const z of [-0.7, 0.7]) { const p = pts[k]; g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 6), toon('#c23b2e'), { pos: [p.x, p.y + 0.22, z] })); }
  outlineAll(g, 0.008);
  return g;
}

function stairPortal(color: string, emissive: string): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.2, 12), toon(color), { pos: [s * 1.1, 1.6, 0] }));
  g.add(mesh(new THREE.BoxGeometry(2.8, 0.2, 0.3), toon(color), { pos: [0, 3.2, 0] }));
  g.add(mesh(new THREE.BoxGeometry(2.4, 0.16, 0.26), toon(shade(color, -0.1)), { pos: [0, 2.9, 0] }));
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.8), new THREE.MeshBasicMaterial({ color: emissive, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  glow.position.y = 1.4;
  g.add(glow);
  outlineAll(g, 0.01);
  return g;
}

/** 천국 · 연화원 */
export function buildHeaven(): THREE.Group {
  const g = new THREE.Group();
  g.add(cloudFloor('#f3ead8', '#ffffff', 5));
  // 연못
  g.add(mesh(new THREE.CircleGeometry(3.2, 40), toon('#7ab8d8', { emissive: '#3a6a9a', emissiveIntensity: 0.4 }), { rot: [-Math.PI / 2, 0, 0], pos: [2.6, 0.02, -3.6], noOutline: true }));
  g.add(mesh(new THREE.TorusGeometry(3.2, 0.14, 8, 48), toon('#d8d0c4'), { rot: [-Math.PI / 2, 0, 0], pos: [2.6, 0.06, -3.6] }));
  const r = rng(12);
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, d = 0.8 + r() * 2.1;
    const lot = buildItem('lotuspot');
    lot.children.forEach((c, k) => { if (k < 2) c.visible = false; });
    lot.position.set(2.6 + Math.cos(a) * d, -0.22, -3.6 + Math.sin(a) * d);
    lot.scale.setScalar(0.9 + r() * 0.4);
    g.add(lot);
  }
  const br = archBridge(4.2, '#efe5cf', 0.6);
  br.position.set(2.6, 0, -3.6);
  g.add(br);
  // 금빛 정자
  const pav = new THREE.Group();
  pav.add(mesh(new THREE.CylinderGeometry(1.9, 2.1, 0.4, 8), toon('#e9dfcc'), { pos: [0, 0.2, 0] }));
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; pav.add(mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.4, 10), toon('#c23b2e'), { pos: [Math.cos(a) * 1.5, 1.6, Math.sin(a) * 1.5] })); }
  const roof = buildRoof(2.2, 2.2, 1.2, 0.5, 30, 30);
  roof.position.y = 2.8;
  roof.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && m.material && (m.material as THREE.MeshToonMaterial).map) (m.material as THREE.MeshToonMaterial).color = new THREE.Color('#f2d27a'); });
  pav.add(roof);
  pav.position.set(-3.6, 0, -4.4);
  outlineAll(pav, 0.012);
  g.add(pav);
  // 매화·구름
  [[-6.4, -1.2], [6.6, 1.4], [-1.2, -7.2]].forEach(([x, z], i) => { const t = buildBlossomTree(20 + i); t.scale.setScalar(0.7); t.position.set(x, 0, z); g.add(t); });
  [[-5, 3.5, -8, 1.4], [5, 4.2, -9, 1.8], [0, 5, -11, 2.2], [-8, 2.6, -4, 1.2], [8, 3, -5, 1.3]].forEach(([x, y, z, s]) => { const p = cloudPuff(s); p.position.set(x, y, z); p.name = 'drift'; g.add(p); });
  // 금빛 빛줄기
  for (let i = 0; i < 4; i++) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.1, 14, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    beam.position.set(-6 + i * 4, 7, -8 + (i % 2) * 2);
    beam.rotation.z = 0.15 - i * 0.08;
    g.add(beam);
  }
  const l = new THREE.PointLight('#fff0c8', 6, 18, 1.2);
  l.position.set(0, 5, -2);
  g.add(l);
  const exit = stairPortal('#efe5cf', '#bfe0ff');
  exit.position.set(-7.6, 0, 2.2);
  exit.rotation.y = Math.PI / 2;
  g.add(exit);
  return g;
}

/** 환생 대기소 */
export function buildReborn(): THREE.Group {
  const g = new THREE.Group();
  g.add(cloudFloor('#3a4a5a', '#6aa8a0', 9));
  // 윤회의 수레바퀴
  const wheel = new THREE.Group();
  wheel.add(mesh(new THREE.TorusGeometry(2.2, 0.18, 12, 60), toon('#5fd0c0', { emissive: '#2f8f84', emissiveIntensity: 0.9 })));
  wheel.add(mesh(new THREE.TorusGeometry(1.2, 0.1, 10, 40), toon('#d9b44a', { emissive: '#6a4a08', emissiveIntensity: 0.7 })));
  for (let k = 0; k < 8; k++) { const sp = mesh(new THREE.BoxGeometry(0.08, 4.4, 0.08), toon('#d9b44a', { emissive: '#6a4a08', emissiveIntensity: 0.5 })); sp.rotation.z = (k / 8) * Math.PI; wheel.add(sp); }
  wheel.add(mesh(new THREE.SphereGeometry(0.4, 20, 14), toon('#e8fff8', { emissive: '#8af0dc', emissiveIntensity: 1.2 })));
  wheel.position.set(0, 3.3, -6.2);
  wheel.name = 'wheel';
  g.add(wheel);
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 10), toon('#3a3a48'), { pos: [0, 0.6, -6.2] }));
  // 대기 의자 줄
  for (let row = 0; row < 3; row++) for (const s of [-1, 1]) {
    const bench = new THREE.Group();
    bench.add(mesh(new THREE.BoxGeometry(2.4, 0.1, 0.5), toon('#ffffff', { map: woodTexture('#6e4128', 4) }), { pos: [0, 0.45, 0] }));
    bench.add(mesh(new THREE.BoxGeometry(2.4, 0.5, 0.08), toon('#5a3420'), { pos: [0, 0.75, -0.22] }));
    for (const x of [-1, 1]) bench.add(mesh(new THREE.BoxGeometry(0.08, 0.45, 0.45), toon('#3a2012'), { pos: [x, 0.22, 0] }));
    bench.position.set(s * 3.3, 0, -1.2 + row * 1.9);
    outlineAll(bench, 0.008);
    g.add(bench);
  }
  // 번호표 전광판
  const [c, ctx] = canvas(512, 160);
  ctx.fillStyle = '#12202a'; ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = '#8af0dc'; ctx.font = '800 64px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('다음 생 · 4,902번', 256, 84);
  g.add(mesh(new THREE.BoxGeometry(3.2, 1.0, 0.12), toon('#ffffff', { map: tex(c), emissive: '#2f8f84', emissiveIntensity: 0.4 }), { pos: [-4.8, 2.6, -5.4] }));
  // 등불 줄
  for (let i = 0; i < 7; i++) { const l = buildLantern(0.6, i % 2 ? '#5fae9a' : '#e0904a'); l.position.set(-4.5 + i * 1.5, 3.6 - Math.sin((i / 6) * Math.PI) * 0.5, -3); g.add(l); }
  const pl = new THREE.PointLight('#8af0dc', 6, 14, 1.3);
  pl.position.set(0, 3.2, -4.5);
  g.add(pl);
  const pl2 = new THREE.PointLight('#ffd0a0', 3, 10, 1.4);
  pl2.position.set(0, 2.5, 2);
  g.add(pl2);
  // 관문: 위(천국) / 아래(지옥) / 뒤(저승 마당)
  const up = stairPortal('#efe5cf', '#ffe7a8'); up.position.set(5.8, 0, -4.2); up.rotation.y = -Math.PI / 2; g.add(up);
  const down = stairPortal('#8e2f26', '#ff8a5a'); down.position.set(-5.8, 0, -4.2); down.rotation.y = Math.PI / 2; g.add(down);
  const back = stairPortal('#5a4378', '#b9a6ff'); back.position.set(-6.2, 0, 2.4); back.rotation.y = Math.PI / 2; g.add(back);
  return g;
}

/** 지옥 · 교화원 (무섭지 않게, 신비롭게) */
export function buildHell(): THREE.Group {
  const g = new THREE.Group();
  g.add(cloudFloor('#3a1e28', '#8a3a2a', 17));
  // 불빛 강 (붉은 금빛 물결)
  const river = mesh(new THREE.PlaneGeometry(26, 2.2, 1, 1), toon('#ff9a4a', { emissive: '#d8582a', emissiveIntensity: 0.9 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.03, -2.6], noOutline: true });
  river.name = 'river';
  g.add(river);
  const br = archBridge(3.2, '#5a4a52', 0.5);
  br.rotation.y = Math.PI / 2;
  br.position.set(0, 0, -2.6);
  g.add(br);
  // 교화 서당
  const hall = new THREE.Group();
  hall.add(mesh(new THREE.BoxGeometry(5, 0.4, 2.6), toon('#4a3a40'), { pos: [0, 0.2, 0] }));
  for (const x of [-2.2, -0.7, 0.7, 2.2]) hall.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.2, 10), toon('#2a1a1a'), { pos: [x, 1.5, 1.1] }));
  hall.add(mesh(new THREE.BoxGeometry(5, 2.2, 0.15), toon('#e9d8c0'), { pos: [0, 1.5, -1.1] }));
  for (let k = 0; k < 4; k++) hall.add(mesh(new THREE.PlaneGeometry(1.0, 1.4), toon('#ffffff', { map: latticeTexture(), emissive: '#ff8a4a', emissiveIntensity: 0.5 }), { pos: [-1.8 + k * 1.2, 1.4, -1.0], noOutline: true }));
  const roof = buildRoof(3.1, 1.9, 1.0, 0.45, 30, 14);
  roof.position.y = 2.6;
  hall.add(roof);
  hall.add(mesh(new THREE.BoxGeometry(1.6, 0.45, 0.08), toon('#ffffff', { map: plaqueTexture('敎化堂', '#2a1a1a', '#ff9a4a') }), { pos: [0, 2.35, 1.2] }));
  for (let k = 0; k < 3; k++) hall.add(mesh(new THREE.BoxGeometry(0.9, 0.35, 0.45), toon('#5a3420'), { pos: [-1.4 + k * 1.4, 0.58, 0.1] }));
  hall.position.set(-1.0, 0, -6.4);
  outlineAll(hall, 0.012);
  g.add(hall);
  // 기둥과 불꽃 등
  [[-7, -5], [7, -5], [-7, 1], [7, 1]].forEach(([x, z]) => {
    const p = new THREE.Group();
    p.add(mesh(new THREE.CylinderGeometry(0.35, 0.45, 3.2, 8), toon('#4a3a40'), { pos: [0, 1.6, 0] }));
    p.add(mesh(new THREE.SphereGeometry(0.35, 14, 10), toon('#ffcf7a', { emissive: '#ff7a2a', emissiveIntensity: 1.5 }), { pos: [0, 3.5, 0] }));
    p.position.set(x, 0, z);
    outlineAll(p, 0.01);
    g.add(p);
  });
  // 떠다니는 불씨 연등 (교화의 상징)
  for (let i = 0; i < 6; i++) { const l = buildLantern(0.55, '#ff7a3a'); l.position.set(-5 + i * 2, 3.4 + (i % 2) * 0.5, -4 - (i % 3)); l.name = 'drift'; g.add(l); }
  const pl = new THREE.PointLight('#ff8a4a', 7, 14, 1.3);
  pl.position.set(0, 2.5, -2.6);
  g.add(pl);
  const exit = stairPortal('#5fae9a', '#8af0dc');
  exit.position.set(7.4, 0, 3.0);
  exit.rotation.y = -Math.PI / 2;
  g.add(exit);
  return g;
}

/** 저승 마당의 來世門 (사후세계 입구) */
export function buildAfterGate(): THREE.Group {
  const g = stairPortal('#2f7a6a', '#8af0dc');
  g.add(mesh(new THREE.BoxGeometry(1.4, 0.42, 0.08), toon('#ffffff', { map: plaqueTexture('來世門', '#1f4f5f', '#f1cf6a') }), { pos: [0, 2.55, 0.18] }));
  return g;
}
