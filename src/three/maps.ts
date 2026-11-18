import * as THREE from 'three';
import { buildBlossomTree, buildBooth, buildHall, buildLantern, buildRoof, buildStoneLantern } from './architecture';
import { mesh, outlineAll, shade, toon } from './materials';
import { canvas, dancheongTexture, fabricTexture, hanjiTexture, irworobongdoTexture, latticeTexture, plaqueTexture, rng, softSprite, tex, woodTexture } from './textures';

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

// ───────────────────────── 마법의 이동 관문 ─────────────────────────
/** 이승 ↔ 저승 관문: 기둥·기와지붕·단청 문짝(열림)·회전하는 문양 원반 */
export function buildMagicGate(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'magicGate';
  const red = toon('#8e2f26');
  for (const s of [-1, 1]) {
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 3.6, 14), red, { pos: [s * 1.45, 1.8, 0] }));
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.3, 12), toon('#8a8296'), { pos: [s * 1.45, 0.15, 0] }));
  }
  g.add(mesh(new THREE.BoxGeometry(3.6, 0.34, 0.4), toon('#ffffff', { map: dancheongTexture() }), { pos: [0, 3.55, 0] }));
  const roof = buildRoof(2.3, 0.8, 0.7, 0.45, 30, 10);
  roof.position.y = 3.75;
  g.add(roof);
  // 문양 원반 (회전)
  const [c, ctx] = canvas(512, 512);
  const gr = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.5, 'rgba(140,170,255,0.8)'); gr.addColorStop(1, 'rgba(90,60,180,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(255,230,160,0.9)'; ctx.lineWidth = 6;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(256, 256, 90 + k * 55, 0, Math.PI * 2); ctx.stroke(); }
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    ctx.beginPath();
    for (let q = 0; q < 30; q++) { const rr = 40 + q * 7, aa = a + q * 0.12; ctx.lineTo(256 + Math.cos(aa) * rr, 256 + Math.sin(aa) * rr); }
    ctx.stroke();
  }
  const swirl = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  swirl.position.set(0, 1.6, -0.05);
  swirl.name = 'swirl';
  swirl.userData.noCam = true;
  g.add(swirl);
  // 단청 문짝 두 짝 (경첩 = 바깥쪽 기둥)
  const doorT = canvas(256, 512);
  doorT[1].fillStyle = '#8e2f26'; doorT[1].fillRect(0, 0, 256, 512);
  doorT[1].strokeStyle = '#f1cf6a'; doorT[1].lineWidth = 8; doorT[1].strokeRect(14, 14, 228, 484);
  doorT[1].fillStyle = '#2f7a6a'; doorT[1].fillRect(40, 60, 176, 140);
  doorT[1].fillStyle = '#f1cf6a'; doorT[1].beginPath(); doorT[1].arc(128, 130, 44, 0, 7); doorT[1].fill();
  doorT[1].fillStyle = '#8e2f26'; doorT[1].beginPath(); doorT[1].arc(128, 130, 22, 0, 7); doorT[1].fill();
  for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) { doorT[1].fillStyle = '#f1cf6a'; doorT[1].beginPath(); doorT[1].arc(60 + j * 68, 260 + k * 46, 7, 0, 7); doorT[1].fill(); }
  const dtex = tex(doorT[0]);
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.name = s < 0 ? 'doorL' : 'doorR';
    hinge.position.set(s * 1.3, 0, 0.05);
    hinge.add(mesh(new THREE.BoxGeometry(1.3, 3.1, 0.1), toon('#ffffff', { map: dtex }), { pos: [-s * 0.65, 1.6, 0] }));
    g.add(hinge);
  }
  outlineAll(g, 0.012);
  const glow = new THREE.PointLight('#a8c0ff', 4, 6, 1.4);
  glow.position.set(0, 2, 0.8);
  g.add(glow);
  return g;
}

// ───────────────────────── 이승 마을 ─────────────────────────
/** 이승 전통 마을 배치 (충돌 계산에도 사용) — [x, z, w, d, 회전(0 북쪽 줄 / 1 남쪽 줄)] */
export const ISEUNG_HOUSES: { x: number; z: number; w: number; d: number; south: boolean; sign?: { text: string; bg: string; fg: string }; wall: string; kind: 'hanok' | 'hall' }[] = [
  { x: -9, z: -7, w: 4.0, d: 3.2, south: false, sign: { text: '행복상회 (마트)', bg: '#2f7f78', fg: '#fff6e0' }, wall: '#e8dcc6', kind: 'hanok' },
  { x: -4, z: -7, w: 3.4, d: 3.2, south: false, sign: { text: '은영이네 셋방', bg: '#5a4a6a', fg: '#f6ead2' }, wall: '#ddd0bc', kind: 'hanok' },
  { x: 1.2, z: -7, w: 4.2, d: 3.4, south: false, sign: { text: '태식 상회', bg: '#2a2f3a', fg: '#e8c45a' }, wall: '#d6c8b8', kind: 'hanok' },
  { x: 6.4, z: -7, w: 4.6, d: 3.4, south: false, sign: { text: '해맑은 경로당', bg: '#8e2f26', fg: '#f1cf6a' }, wall: '#efe2c8', kind: 'hanok' },
  { x: -9, z: 5, w: 4.2, d: 3.2, south: true, sign: { text: '햇살 보육원', bg: '#e0904a', fg: '#fffaf0' }, wall: '#f2e2c4', kind: 'hanok' },
  { x: -4, z: 5, w: 3.6, d: 3.2, south: true, sign: { text: '할매국밥', bg: '#8e2f26', fg: '#fff6e0' }, wall: '#e8d0b0', kind: 'hanok' },
  { x: 1.2, z: 5, w: 4.0, d: 3.2, south: true, sign: { text: '한빛상사', bg: '#3a5a8a', fg: '#ffffff' }, wall: '#dcd4c6', kind: 'hanok' },
];
export const ISEUNG_STALLS: [number, number][] = [[8.2, 2.6], [10.4, 2.6], [12.6, 2.6], [9.2, 5.4], [11.6, 5.4]];
export const ISEUNG_TREES: [number, number, number][] = [
  [-13, 9, 1], [-11, 15, 1.2], [-6, 16, 1.3], [0, 15.5, 1.1], [6, 16.5, 1.3], [12, 15, 1.2], [15, 9, 1], [-15, -4, 1], [15, -6, 1.1], [-2, 9, 0.8], [7.5, 8.6, 0.9],
];

function hanokHouse(h: (typeof ISEUNG_HOUSES)[number], seed: number): THREE.Group {
  const g = new THREE.Group();
  const H = 2.6;
  // 기단
  g.add(mesh(new THREE.BoxGeometry(h.w + 0.5, 0.35, h.d + 0.5), toon('#9a92a6'), { pos: [0, 0.17, 0] }));
  // 벽 + 기둥 + 창호
  g.add(mesh(new THREE.BoxGeometry(h.w, H, h.d), toon(h.wall), { pos: [0, 0.35 + H / 2, 0] }));
  const lat = latticeTexture();
  const n = Math.max(2, Math.round(h.w / 1.3));
  for (let k = 0; k < n; k++) {
    const x = -h.w / 2 + (h.w / n) * (k + 0.5);
    g.add(mesh(new THREE.PlaneGeometry(h.w / n - 0.35, H - 0.8), toon('#ffffff', { map: lat, emissive: '#ffb066', emissiveIntensity: 0.55 }), { pos: [x, 0.35 + H / 2, h.d / 2 + 0.01], noOutline: true }));
  }
  for (let k = 0; k <= n; k++) g.add(mesh(new THREE.BoxGeometry(0.16, H, 0.16), toon('#6a3a22'), { pos: [-h.w / 2 + (h.w / n) * k, 0.35 + H / 2, h.d / 2 + 0.04] }));
  // 툇마루
  g.add(mesh(new THREE.BoxGeometry(h.w, 0.12, 0.7), toon('#ffffff', { map: woodTexture('#7a5236', seed) }), { pos: [0, 0.55, h.d / 2 + 0.4] }));
  const roof = buildRoof(h.w / 2 + 0.75, h.d / 2 + 0.75, 1.1, 0.45, 30, 14);
  roof.position.y = 0.35 + H;
  g.add(roof);
  if (h.sign) g.add(mesh(new THREE.BoxGeometry(Math.min(h.w - 0.4, 2.8), 0.5, 0.1), toon('#ffffff', { map: signTexture(h.sign.text, h.sign.bg, h.sign.fg, 640, 140, 54), emissive: h.sign.bg, emissiveIntensity: 0.2 }), { pos: [0, 0.35 + H - 0.3, h.d / 2 + 0.18] }));
  // 처마 초롱
  const l = buildLantern(0.55, '#e0582e');
  l.position.set(h.w / 2 - 0.3, 2.4, h.d / 2 + 0.6);
  g.add(l);
  outlineAll(g, 0.012);
  return g;
}

function pineTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 8), toon('#5a3a2a'), { pos: [0, 1.1, 0] }));
  const greens = ['#3f6a5a', '#4f7a62', '#5a8a6a'];
  for (let k = 0; k < 3; k++) g.add(mesh(new THREE.ConeGeometry(1.3 - k * 0.3, 1.4, 9), toon(greens[k]), { pos: [0, 1.8 + k * 0.75, 0] }));
  outlineAll(g, 0.012);
  g.scale.setScalar(scale);
  return g;
}

export function buildIseung(): { group: THREE.Group; lights: THREE.PointLight[]; portal: THREE.Group } {
  const g = new THREE.Group();
  const lights: THREE.PointLight[] = [];
  // 땅: 흙길 + 풀밭
  const [gc, gx] = canvas(512, 512);
  gx.fillStyle = '#6e6a5a'; gx.fillRect(0, 0, 512, 512);
  const r0 = rng(14);
  for (let i = 0; i < 260; i++) { gx.fillStyle = `rgba(${90 + r0() * 60},${110 + r0() * 50},${80 + r0() * 30},0.35)`; gx.beginPath(); gx.arc(r0() * 512, r0() * 512, 6 + r0() * 22, 0, 7); gx.fill(); }
  const grass = mesh(new THREE.PlaneGeometry(70, 60), toon('#ffffff', { map: tex(gc, { repeat: [10, 9] }) }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0, 4], noOutline: true });
  grass.receiveShadow = true;
  g.add(grass);
  const [pc, px] = canvas(256, 256);
  px.fillStyle = '#b8a888'; px.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) { px.fillStyle = `rgba(120,100,80,${0.15 + r0() * 0.2})`; px.beginPath(); px.ellipse(r0() * 256, r0() * 256, 10 + r0() * 14, 6 + r0() * 8, r0() * 3, 0, 7); px.fill(); }
  const road = mesh(new THREE.PlaneGeometry(36, 4.2), toon('#ffffff', { map: tex(pc, { repeat: [9, 1] }) }), { rot: [-Math.PI / 2, 0, 0], pos: [-1, 0.01, 0], noOutline: true });
  road.receiveShadow = true;
  g.add(road);
  const plaza = mesh(new THREE.CircleGeometry(4.2, 32), toon('#ffffff', { map: tex(pc, { repeat: [2, 2] }) }), { rot: [-Math.PI / 2, 0, 0], pos: [10.4, 0.012, 4.0], noOutline: true });
  plaza.receiveShadow = true;
  g.add(plaza);
  // 한옥들
  ISEUNG_HOUSES.forEach((h, i) => {
    const b = hanokHouse(h, i + 3);
    b.position.set(h.x, 0, h.z);
    if (h.south) b.rotation.y = Math.PI;
    g.add(b);
  });
  // 관아 (마을 서북쪽)
  const gov = buildHall({ bays: 3, bayW: 2.0, depth: 3, colH: 2.8, roofH: 1.5, plaque: '官衙', base: 0.6 });
  gov.position.set(-14.5, 0, -9.5);
  gov.rotation.y = 0.35;
  g.add(gov);
  // 장터 좌판
  const awnings = ['#c23b2e', '#2f7a6a', '#e0a040', '#5a4378', '#e0582e'];
  ISEUNG_STALLS.forEach(([x, z], i) => {
    const st = new THREE.Group();
    st.add(mesh(new THREE.BoxGeometry(1.7, 0.8, 0.9), toon('#ffffff', { map: woodTexture('#7a4a2e', 30 + i) }), { pos: [0, 0.4, 0] }));
    for (const [px2, pz] of [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]]) st.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.0, 6), toon('#4a2a1a'), { pos: [px2, 1.0, pz] }));
    st.add(mesh(new THREE.BoxGeometry(2.0, 0.06, 1.3), toon(awnings[i % 5], { map: fabricTexture(awnings[i % 5], 'stripe', 'rgba(255,255,255,0.35)') }), { pos: [0, 2.0, 0], rot: [0.12, 0, 0] }));
    const goods = ['#e8c45a', '#c23b2e', '#5fae9a', '#f2e2c8', '#8a6ac0'];
    for (let k = 0; k < 6; k++) st.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), toon(goods[(k + i) % 5]), { pos: [-0.55 + (k % 3) * 0.55, 0.9, -0.15 + Math.floor(k / 3) * 0.3] }));
    st.position.set(x, 0, z);
    st.rotation.y = z > 4 ? Math.PI : 0;
    outlineAll(st, 0.008);
    g.add(st);
  });
  // 강 + 돌다리 + 둑
  const water = mesh(new THREE.PlaneGeometry(70, 4.2), toon('#5a7ac0', { emissive: '#1a3a7a', emissiveIntensity: 0.45 }), { rot: [-Math.PI / 2, 0, 0], pos: [0, -0.06, 10.5], noOutline: true });
  water.name = 'river';
  g.add(water);
  for (const z of [8.3, 12.7]) g.add(mesh(new THREE.BoxGeometry(70, 0.25, 0.4), toon('#8a8296'), { pos: [0, 0.05, z], noOutline: true }));
  const br = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 12; k++) pts.push(V(0, Math.sin((k / 12) * Math.PI) * 0.7 + 0.1, 8 + (k / 12) * 5));
  for (const x of [-0.9, 0.9]) br.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().add(V(x, 0.5, 0)))), 24, 0.06, 6), toon('#c23b2e')));
  for (let k = 1; k < 12; k++) br.add(mesh(new THREE.BoxGeometry(1.9, 0.12, 0.46), toon('#9a92a6'), { pos: [0, pts[k].y, pts[k].z] }));
  br.position.x = 4;
  outlineAll(br, 0.008);
  g.add(br);
  // 산과 숲
  [[-20, 26, 9, '#4a5a7a'], [-4, 30, 12, '#3e4e6e'], [14, 27, 10, '#4a5a7a'], [28, 18, 8, '#56668a'], [-28, 12, 7, '#56668a']].forEach(([x, z, h, c]) => {
    g.add(mesh(new THREE.ConeGeometry((h as number) * 1.4, h as number, 7), toon(c as string), { pos: [x as number, (h as number) / 2 - 0.5, z as number], noOutline: true }));
  });
  ISEUNG_TREES.forEach(([x, z, s2]) => { const t = pineTree(s2); t.position.set(x, 0, z); g.add(t); });
  [[-12, 1.8], [12.5, -2.8]].forEach(([x, z], i) => { const t = buildBlossomTree(40 + i); t.scale.setScalar(0.65); t.position.set(x, 0, z); g.add(t); });
  // 돌담 (마을 뒤)
  for (const x of [-12, -4, 4, 12]) g.add(mesh(new THREE.BoxGeometry(7.6, 1.1, 0.5), toon('#a89c90'), { pos: [x, 0.55, -10.2] }));
  // 등불 기둥 + 빛
  [[-13, -2.2], [-6.5, 2.2], [-1.4, -2.2], [5.0, 2.2], [10.4, 1.0], [8.0, 7.6]].forEach(([x, z]) => {
    const l = buildStoneLantern();
    l.position.set(x, 0, z);
    l.scale.setScalar(0.85);
    g.add(l);
    const pl = new THREE.PointLight('#ffcf8a', 4.5, 8, 1.5);
    pl.position.set(x, 1.6, z);
    g.add(pl);
    lights.push(pl);
  });
  // 저승 관문 (서쪽 끝)
  const portal = buildMagicGate();
  portal.position.set(-17.2, 0, 0);
  portal.rotation.y = Math.PI / 2;
  g.add(portal);
  const moon = new THREE.PointLight('#c8d0ff', 2, 30, 1);
  moon.position.set(0, 10, 4);
  g.add(moon);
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

// ───────────────────────── 저승 관청 본관 (방 6개) ─────────────────────────
/** 벽 (충돌 겸용) [x0, z0, x1, z1] — 북쪽 방 3개 / 복도 / 남쪽 방 3개, 문틈 1.8m */
export const OFFICE_WALLS: [number, number, number, number][] = (() => {
  const w: [number, number, number, number][] = [];
  const T = 0.3;
  // 바깥벽 (서쪽 입구 틈 z -1.2..1.2)
  w.push([-12, -8.15, 12, -7.85], [-12, 7.85, 12, 8.15], [11.85, -8, 12.15, 8], [-12.15, -8, -11.85, -1.3], [-12.15, 1.3, -11.85, 8]);
  // 복도 벽 (z = ±1.6), 각 방 가운데 문틈
  for (const z of [-1.6, 1.6]) for (const [x0, x1] of [[-12, -8.9], [-7.1, -0.9], [0.9, 7.1], [8.9, 12]] as [number, number][]) w.push([x0, z - T / 2, x1, z + T / 2]);
  // 방 칸막이 (x = ±4)
  for (const x of [-4, 4]) { w.push([x - T / 2, -8, x + T / 2, -1.6]); w.push([x - T / 2, 1.6, x + T / 2, 8]); }
  return w;
})();
export const OFFICE_ROOMS: { id: string; name: string; x: number; z: number }[] = [
  { id: 'archive', name: '기록 보관소', x: -8, z: -4.8 },
  { id: 'interrogation', name: '심문실', x: 0, z: -4.8 },
  { id: 'evidence', name: '증거 조사실', x: 8, z: -4.8 },
  { id: 'waiting', name: '대기실', x: -8, z: 4.8 },
  { id: 'lounge', name: '직원 휴게실', x: 0, z: 4.8 },
  { id: 'yeomra', name: '염라대왕 집무실', x: 8, z: 4.8 },
];
export const OFFICE_PROPS: [number, number, number][] = [
  [-10.4, -6.6, 0.6], [-8, -6.6, 0.6], [-5.6, -6.6, 0.6], [-10.4, -3.6, 0.5], // 서가
  [0, -5.4, 0.9], // 심문 탁자
  [8, -7.2, 0.6], [8.4, -4.4, 0.8], // 증거판·탁자
  [-9.8, 3.6, 0.5], [-6.2, 3.6, 0.5], [-9.8, 6.0, 0.5], [-6.2, 6.0, 0.5], // 대기 의자
  [0, 5.2, 0.8], // 찻상
  [8, 6.6, 1.0], // 집무 책상
];

export function buildOffice(): THREE.Group {
  const g = new THREE.Group();
  const floorT = woodTexture('#6e4a32', 51).clone();
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  floorT.repeat.set(8, 6);
  floorT.needsUpdate = true;
  const floor = mesh(new THREE.PlaneGeometry(24, 16), toon('#ffffff', { map: floorT }), { rot: [-Math.PI / 2, 0, 0], noOutline: true });
  floor.receiveShadow = true;
  g.add(floor);
  // 복도 깔개
  g.add(mesh(new THREE.PlaneGeometry(23, 2.4), toon('#5a2a3a', { map: fabricTexture('#5a2a3a', 'cloud', 'rgba(232,196,90,0.25)') }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, 0], noOutline: true }));
  const wallMat = toon('#e9dfcc');
  const trim = toon('#8e2f26');
  OFFICE_WALLS.forEach(([x0, z0, x1, z1]) => {
    const w = x1 - x0, d = z1 - z0;
    g.add(mesh(new THREE.BoxGeometry(w, 2.8, d), wallMat, { pos: [(x0 + x1) / 2, 1.4, (z0 + z1) / 2], outlineWidth: 0.01 }));
    g.add(mesh(new THREE.BoxGeometry(w + 0.04, 0.22, d + 0.04), trim, { pos: [(x0 + x1) / 2, 2.8, (z0 + z1) / 2], noOutline: true }));
    g.add(mesh(new THREE.BoxGeometry(w + 0.04, 0.3, d + 0.04), toon('#4a2a1a'), { pos: [(x0 + x1) / 2, 0.15, (z0 + z1) / 2], noOutline: true }));
  });
  // 방 현판
  const hanja: Record<string, string> = { archive: '記錄庫', interrogation: '審問室', evidence: '證據室', waiting: '待合室', lounge: '休憩室', yeomra: '執務室' };
  OFFICE_ROOMS.forEach((r) => {
    const north = r.z < 0;
    g.add(mesh(new THREE.BoxGeometry(1.5, 0.45, 0.08), toon('#ffffff', { map: plaqueTexture(hanja[r.id], '#2a2238', '#e8c45a') }), { pos: [r.x, 2.45, north ? -1.42 : 1.42], rot: [0, north ? 0 : Math.PI, 0] }));
  });
  // 기록 보관소: 서가
  [[-10.4, -6.6], [-8, -6.6], [-5.6, -6.6], [-10.4, -3.6]].forEach(([x, z]) => { const b = buildItem('bookshelf'); b.position.set(x, 0, z); b.scale.setScalar(1.25); g.add(b); });
  for (let k = 0; k < 5; k++) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), toon('#efe5cf'), { pos: [-6.2 + k * 0.15, 0.9, -3.4], rot: [0, 0, Math.PI / 2] }));
  // 심문실: 탁자 + 의자 + 매달린 등
  const tbl = buildItem('desk'); tbl.position.set(0, 0, -5.4); tbl.scale.setScalar(1.3); g.add(tbl);
  for (const z of [-6.4, -4.4]) { const c = buildItem('chair'); c.position.set(0, 0, z); c.rotation.y = z < -5 ? 0 : Math.PI; g.add(c); }
  const hl = buildLantern(0.7, '#e0904a'); hl.position.set(0, 2.4, -5.4); g.add(hl);
  // 증거 조사실: 증거판 (핀·붉은 실)
  const [bc, bx] = canvas(512, 320);
  bx.fillStyle = '#7a5a3a'; bx.fillRect(0, 0, 512, 320);
  bx.fillStyle = '#c9a87a'; bx.fillRect(14, 14, 484, 292);
  const pins: [number, number][] = [];
  const rr = rng(33);
  for (let k = 0; k < 9; k++) { const x = 50 + rr() * 400, y = 40 + rr() * 220; pins.push([x, y]); bx.fillStyle = k % 3 ? '#f4f0e6' : '#e8e0f0'; bx.fillRect(x - 30, y - 22, 60, 44); bx.fillStyle = '#3a2a2a'; for (let j = 0; j < 3; j++) bx.fillRect(x - 22, y - 12 + j * 9, 44 - j * 8, 3); }
  bx.strokeStyle = '#c23b2e'; bx.lineWidth = 3;
  for (let k = 0; k < pins.length - 1; k += 1) { bx.beginPath(); bx.moveTo(pins[k][0], pins[k][1] - 22); bx.lineTo(pins[(k + 3) % pins.length][0], pins[(k + 3) % pins.length][1] - 22); bx.stroke(); }
  pins.forEach(([x, y]) => { bx.fillStyle = '#c23b2e'; bx.beginPath(); bx.arc(x, y - 22, 6, 0, 7); bx.fill(); });
  g.add(mesh(new THREE.BoxGeometry(3.4, 2.1, 0.1), toon('#ffffff', { map: tex(bc) }), { pos: [8, 1.5, -7.7] }));
  const etbl = buildItem('table'); etbl.position.set(8.4, 0, -4.4); etbl.scale.setScalar(1.8); g.add(etbl);
  const glass = buildItem('orb'); glass.position.set(8.4, 0.7, -4.4); glass.scale.setScalar(0.6); g.add(glass);
  // 대기실: 긴 의자 + 번호판
  [[-9.8, 3.6], [-6.2, 3.6], [-9.8, 6.0], [-6.2, 6.0]].forEach(([x, z]) => {
    const bench = new THREE.Group();
    bench.add(mesh(new THREE.BoxGeometry(2.2, 0.1, 0.5), toon('#ffffff', { map: woodTexture('#6e4128', 4) }), { pos: [0, 0.45, 0] }));
    bench.add(mesh(new THREE.BoxGeometry(2.2, 0.5, 0.08), toon('#5a3420'), { pos: [0, 0.75, 0.22] }));
    for (const xx of [-0.95, 0.95]) bench.add(mesh(new THREE.BoxGeometry(0.08, 0.45, 0.45), toon('#3a2012'), { pos: [xx, 0.22, 0] }));
    bench.position.set(x, 0, z);
    outlineAll(bench, 0.008);
    g.add(bench);
  });
  // 휴게실: 찻상·방석·화로
  const tea = buildItem('table'); tea.position.set(0, 0, 5.2); tea.scale.setScalar(1.6); g.add(tea);
  for (const [x, z] of [[-1.1, 5.2], [1.1, 5.2], [0, 6.3]]) g.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.12, 16), toon('#8e4a5a'), { pos: [x, 0.06, z] }));
  const plant = buildItem('bamboo'); plant.position.set(3.2, 0, 7.2); g.add(plant);
  const lotus = buildItem('lotuspot'); lotus.position.set(-3.2, 0, 7.2); g.add(lotus);
  // 집무실: 일월오봉도 + 책상
  g.add(mesh(new THREE.BoxGeometry(5.6, 2.3, 0.08), toon('#ffffff', { map: irworobongdoTexture() }), { pos: [8, 1.5, 7.7] }));
  const desk = buildItem('desk'); desk.position.set(8, 0, 6.4); desk.scale.setScalar(1.5); desk.rotation.y = Math.PI; g.add(desk);
  const throne = buildItem('throne'); throne.position.set(8, 0, 7.3); throne.rotation.y = Math.PI; throne.scale.setScalar(0.9); g.add(throne);
  // 조명
  [[-8, -4.8], [0, -4.8], [8, -4.8], [-8, 4.8], [0, 4.8], [8, 4.8], [-6, 0], [6, 0]].forEach(([x, z]) => {
    const l = new THREE.PointLight('#ffd0a0', 4, 8, 1.5);
    l.position.set(x, 2.5, z);
    g.add(l);
  });
  for (let i = 0; i < 6; i++) { const l = buildLantern(0.5); l.position.set(-10 + i * 4, 2.5, 0); g.add(l); }
  return g;
}
