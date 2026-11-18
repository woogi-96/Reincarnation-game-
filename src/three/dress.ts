import * as THREE from 'three';
import { buildBlossomTree, buildLantern, buildRoof, buildStoneLantern } from './architecture';
import { buildItem } from './maps';
import { mesh, outlineAll, shade, toon } from './materials';
import { rng } from './textures';

/**
 * 공간 채우기 — 맵 가장자리·막다른 길이 비어 보이지 않도록 소품을 둘러 세운다.
 * 이동 범위 바로 바깥에 놓으므로 길을 막지 않고, 바깥 줄에는 큰 나무·담장으로 공간을 감싼다.
 */
export type Theme = 'village' | 'jeoseung' | 'heaven' | 'reborn' | 'hell';

const geoCache = new Map<string, THREE.BufferGeometry>();
const G = (k: string, make: () => THREE.BufferGeometry) => { if (!geoCache.has(k)) geoCache.set(k, make()); return geoCache.get(k)!; };

export function bush(color = '#4f7a5a', s = 1): THREE.Group {
  const g = new THREE.Group();
  const geo = G('bush', () => new THREE.IcosahedronGeometry(0.42, 1));
  [[0, 0.32, 0, 1], [0.38, 0.26, 0.1, 0.8], [-0.36, 0.25, -0.05, 0.78], [0.05, 0.55, 0.05, 0.7]].forEach(([x, y, z, k], i) => g.add(mesh(geo, toon(i % 2 ? color : shade(color, 0.06)), { pos: [x, y, z], scale: k })));
  // 작은 꽃
  for (let i = 0; i < 4; i++) g.add(mesh(G('flower', () => new THREE.SphereGeometry(0.05, 6, 4)), toon(['#f4a8bc', '#fff3c0', '#d8b8ff'][i % 3]), { pos: [Math.sin(i * 2) * 0.4, 0.55 + (i % 2) * 0.1, Math.cos(i * 2) * 0.3], noOutline: true }));
  g.scale.setScalar(s);
  return g;
}

export function rock(color = '#8a8296', s = 1): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(G('rock', () => new THREE.DodecahedronGeometry(0.4, 0)), toon(color), { pos: [0, 0.22, 0], scale: [1.2, 0.7, 1] }));
  g.add(mesh(G('rock', () => new THREE.DodecahedronGeometry(0.4, 0)), toon(shade(color, -0.05)), { pos: [0.38, 0.12, 0.12], scale: 0.5 }));
  g.scale.setScalar(s);
  return g;
}

/** 장독대 옹기 */
export function onggi(n = 3): THREE.Group {
  const g = new THREE.Group();
  const prof = [0, 0.16, 0.24, 0.26, 0.22, 0.14, 0.15].map((r, i) => new THREE.Vector2(r, i * 0.09));
  const geo = G('onggi', () => new THREE.LatheGeometry(prof, 16));
  g.add(mesh(G('jangdok', () => new THREE.BoxGeometry(1.6, 0.18, 0.9)), toon('#8a8296'), { pos: [0, 0.09, 0] }));
  for (let i = 0; i < n; i++) {
    const s = 0.9 + (i % 2) * 0.35;
    g.add(mesh(geo, toon('#6a3e2a'), { pos: [-0.5 + i * 0.5, 0.18, (i % 2) * 0.15], scale: s }));
    g.add(mesh(G('lid', () => new THREE.CylinderGeometry(0.17, 0.2, 0.05, 14)), toon('#5a3222'), { pos: [-0.5 + i * 0.5, 0.18 + 0.56 * s, (i % 2) * 0.15] }));
  }
  return g;
}

/** 싸리 울타리 */
export function fence(len = 2.4): THREE.Group {
  const g = new THREE.Group();
  const wood = toon('#8a6a46');
  const n = Math.round(len / 0.12);
  for (let i = 0; i < n; i++) g.add(mesh(G('twig', () => new THREE.CylinderGeometry(0.025, 0.03, 1.0, 5)), wood, { pos: [-len / 2 + i * 0.12, 0.5 + Math.sin(i * 1.7) * 0.04, Math.sin(i) * 0.02], rot: [0, 0, Math.sin(i * 3) * 0.06], noOutline: true }));
  for (const y of [0.35, 0.75]) g.add(mesh(new THREE.BoxGeometry(len, 0.05, 0.06), toon('#6a4a2a'), { pos: [0, y, 0.04] }));
  return g;
}

/** 기와 얹은 돌담 */
export function tileWall(len = 3): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(len, 1.5, 0.5), toon('#c9bba8'), { pos: [0, 0.75, 0] }));
  g.add(mesh(new THREE.BoxGeometry(len, 0.5, 0.52), toon('#7a6a68'), { pos: [0, 0.25, 0], noOutline: true }));
  for (let i = 0; i < Math.round(len / 0.5); i++) g.add(mesh(G('wstone', () => new THREE.DodecahedronGeometry(0.12, 0)), toon('#9a8a88'), { pos: [-len / 2 + 0.25 + i * 0.5, 0.25 + (i % 2) * 0.12, 0.27], noOutline: true }));
  const r = buildRoof(len / 2 + 0.15, 0.48, 0.32, 0.08, 16, 6);
  r.position.y = 1.5;
  g.add(r);
  return g;
}

function pine(s = 1, dark = false): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(G('trunk', () => new THREE.CylinderGeometry(0.12, 0.2, 2.2, 7)), toon('#5a3a2a'), { pos: [0, 1.1, 0] }));
  const greens = dark ? ['#2a3a3a', '#334444', '#3a4a48'] : ['#3f6a5a', '#4f7a62', '#5a8a6a'];
  for (let k = 0; k < 3; k++) g.add(mesh(G('cone' + k, () => new THREE.ConeGeometry(1.3 - k * 0.3, 1.4, 8)), toon(greens[k]), { pos: [0, 1.8 + k * 0.75, 0] }));
  g.scale.setScalar(s);
  return g;
}

function cloudPuff(s = 1): THREE.Group {
  const g = new THREE.Group();
  const m = toon('#f8f4ff', { emissive: '#c8b8f0', emissiveIntensity: 0.45 });
  [[0, 0.3, 0, 1], [0.6, 0.2, 0.1, 0.7], [-0.6, 0.2, 0, 0.75]].forEach(([x, y, z, k]) => g.add(mesh(G('puff', () => new THREE.SphereGeometry(0.5, 14, 10)), m, { pos: [x, y, z], scale: k, noOutline: true })));
  g.scale.setScalar(s);
  return g;
}

function flowerBed(colors: string[]): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(G('bed', () => new THREE.CylinderGeometry(0.7, 0.75, 0.15, 14)), toon('#6a5040'), { pos: [0, 0.07, 0], noOutline: true }));
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = 0.15 + (i % 4) * 0.13;
    g.add(mesh(G('stem', () => new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4)), toon('#4f7a4a'), { pos: [Math.cos(a) * r, 0.28, Math.sin(a) * r], noOutline: true }));
    g.add(mesh(G('bloom', () => new THREE.SphereGeometry(0.07, 8, 6)), toon(colors[i % colors.length]), { pos: [Math.cos(a) * r, 0.45, Math.sin(a) * r], noOutline: true }));
  }
  return g;
}

function fireLamp(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.4, 8), toon('#3a2a30'), { pos: [0, 0.7, 0] }));
  g.add(mesh(G('fire', () => new THREE.SphereGeometry(0.2, 12, 10)), toon('#ffcf7a', { emissive: '#ff7a2a', emissiveIntensity: 1.4 }), { pos: [0, 1.55, 0] }));
  return g;
}

/** 테마별로 '가장자리 소품' 한 개를 고른다 */
function edgeProp(theme: Theme, r: () => number): THREE.Object3D {
  const k = r();
  switch (theme) {
    case 'village':
      if (k < 0.22) return fence(2.2 + r());
      if (k < 0.4) return bush(r() < 0.5 ? '#4f7a5a' : '#5a8a5a', 0.9 + r() * 0.5);
      if (k < 0.5) return onggi(2 + Math.floor(r() * 3));
      if (k < 0.62) return rock('#8a8296', 0.8 + r() * 0.6);
      if (k < 0.72) return flowerBed(['#f4a8bc', '#fff3c0', '#c8a0f0', '#ff9a7a']);
      if (k < 0.84) { const b = buildItem('bamboo'); b.scale.setScalar(1.3); return b; }
      return pine(0.8 + r() * 0.4);
    case 'jeoseung':
      if (k < 0.35) return tileWall(3);
      if (k < 0.5) return pine(0.9 + r() * 0.3);
      if (k < 0.62) { const l = buildStoneLantern(); l.scale.setScalar(0.85); return l; }
      if (k < 0.75) return bush('#4a6a6a', 1);
      if (k < 0.87) { const p = buildItem('lotuspot'); p.scale.setScalar(1.3); return p; }
      return rock('#7a7288', 1);
    case 'heaven':
      if (k < 0.3) return cloudPuff(1 + r());
      if (k < 0.55) return flowerBed(['#ffd0e0', '#fff6c8', '#d8e8ff', '#f4b8ff']);
      if (k < 0.7) { const p = buildItem('lotuspot'); p.scale.setScalar(1.4); return p; }
      if (k < 0.85) return bush('#7aa88a', 1);
      { const t = buildBlossomTree(Math.floor(r() * 50)); t.scale.setScalar(0.45); return t; }
    case 'reborn':
      if (k < 0.3) { const l = buildLantern(0.6, r() < 0.5 ? '#5fae9a' : '#e0904a'); l.position.y = 0.8; const g = new THREE.Group(); g.add(l); g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 6), toon('#3a3a48'), { pos: [0, 0.8, -0.1] })); return g; }
      if (k < 0.55) return cloudPuff(0.8 + r() * 0.6);
      if (k < 0.75) return rock('#5a6a78', 1);
      return bush('#3a6a6a', 1);
    case 'hell':
      if (k < 0.35) return rock('#4a3a40', 1 + r() * 0.6);
      if (k < 0.55) return fireLamp();
      if (k < 0.8) return pine(0.8 + r() * 0.4, true);
      return bush('#5a3a3a', 1);
  }
}

/**
 * 이동 범위(bounds) 둘레를 소품으로 채운다.
 * @param avoid 관문·문·출구처럼 비워 둘 지점 [x, z, 반경]
 */
export function dressPerimeter(group: THREE.Group, b: { x0: number; x1: number; z0: number; z1: number }, theme: Theme, avoid: [number, number, number][], seed = 1, outer = true) {
  const r = rng(seed * 97 + 13);
  const pad = 0.75;
  const sides: [number, number, number, number, number][] = [
    [b.x0, b.z0 - pad, b.x1, b.z0 - pad, 0], // 북쪽
    [b.x0, b.z1 + pad, b.x1, b.z1 + pad, Math.PI], // 남쪽
    [b.x0 - pad, b.z0, b.x0 - pad, b.z1, Math.PI / 2], // 서쪽
    [b.x1 + pad, b.z0, b.x1 + pad, b.z1, -Math.PI / 2], // 동쪽
  ];
  const holder = new THREE.Group();
  holder.name = 'dressing';
  sides.forEach(([ax, az, bx, bz, rot]) => {
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(2, Math.round(len / 2.2));
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const x = ax + (bx - ax) * k + (r() - 0.5) * 0.4, z = az + (bz - az) * k + (r() - 0.5) * 0.4;
      if (avoid.some(([ox, oz, rr]) => Math.hypot(ox - x, oz - z) < rr)) continue;
      const south = rot === Math.PI;
      // 카메라가 주로 머무는 남쪽 가장자리는 낮은 소품만 (시야를 가리지 않게)
      const p = south ? (r() < 0.5 ? bush(theme === 'hell' ? '#5a3a3a' : '#4f7a5a', 0.7) : theme === 'heaven' || theme === 'reborn' ? cloudPuff(0.6) : rock(theme === 'hell' ? '#4a3a40' : '#8a8296', 0.7)) : edgeProp(theme, r);
      p.position.set(x, 0, z);
      p.rotation.y = rot + (r() - 0.5) * 0.5;
      holder.add(p);
      // 바깥 줄: 큰 나무·담·구름으로 공간을 감싼다
      if (outer && !south && r() < 0.7) {
        const o = theme === 'village' ? pine(1.1 + r() * 0.6) : theme === 'jeoseung' ? pine(1.2 + r() * 0.5) : theme === 'hell' ? pine(1.2, true) : cloudPuff(1.6 + r());
        const nx = rot === 0 ? 0 : rot === Math.PI ? 0 : rot > 0 ? -1 : 1;
        const nz = rot === 0 ? -1 : rot === Math.PI ? 1 : 0;
        o.position.set(x + nx * (1.6 + r() * 1.2), theme === 'heaven' || theme === 'reborn' ? 0.6 + r() : 0, z + nz * (1.6 + r() * 1.2));
        holder.add(o);
      }
    }
  });
  outlineAll(holder, 0.01);
  holder.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && c.name !== '__outline') { m.castShadow = true; } });
  group.add(holder);
}
