import * as THREE from 'three';
import type { CharacterLook } from '../data/types';
import { faceTexture, type Expression, type FaceState } from './face';
import { buildHair, lockGeometry, sp } from './hair';
import { addRim, mesh, outlineAll, shade, toon } from './materials';
import { canvas, fabricTexture, tex } from './textures';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export interface Character {
  root: THREE.Group;
  look: CharacterLook;
  kind: 'human' | 'dokkaebi' | 'ghost' | 'dog';
  setExpression(e: Expression): void;
  setSuspicion(s: number): void;
  talk(ms?: number): void;
  update(t: number, dt: number): void;
  headWorld(): THREE.Vector3;
  dispose(): void;
  /** 이승에서 혼령처럼 빛나는 오라 */
  setTranslucent?(on: boolean): void;
  /** 이동 애니메이션 */
  setMotion?(kind: 'idle' | 'walk' | 'run' | 'jump' | 'float', phase: number, amount?: number): void;
  /** 0 = 사람, 1 = 반투명 귀신 (플레이어 전용, 재질 복제 필요) */
  setGhost?(k: number): void;
}

/** 공통: 얼굴 애니메이션(눈 깜빡임·말하기) 상태 머신 */
class FaceAnim {
  expr: Expression = 'neutral';
  nextBlink = 1 + Math.random() * 3;
  blinkUntil = 0;
  talkUntil = 0;
  current = '';
  constructor(private mat: THREE.MeshToonMaterial, private spec: Parameters<typeof faceTexture>[0]) {
    this.apply(0);
  }
  apply(t: number) {
    if (t > this.nextBlink) {
      this.blinkUntil = t + 0.12;
      this.nextBlink = t + 2 + Math.random() * 3.5;
    }
    const blink = t < this.blinkUntil;
    const talk = t < this.talkUntil && Math.floor(t * 9) % 2 === 0;
    const st: FaceState = { expr: this.expr, blink, talk };
    const key = st.expr + blink + talk;
    if (key !== this.current) {
      this.current = key;
      this.mat.map = faceTexture(this.spec, st);
      this.mat.needsUpdate = true;
    }
  }
}

// ───────────────────────── 몸통 프로파일 ─────────────────────────
function lathe(profile: [number, number][], color: string | THREE.Texture, zScale = 0.66, segs = 40): THREE.Mesh {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y));
  const geo = new THREE.LatheGeometry(pts, segs);
  geo.scale(1, 1, zScale);
  geo.computeVertexNormals();
  const mat = typeof color === 'string' ? toon(color) : toon('#ffffff', { map: color });
  return mesh(geo, mat);
}

function tube(points: THREE.Vector3[], r: number, color: string | THREE.Material, segs = 20, rEnd?: number): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, segs, r, 12, false);
  if (rEnd !== undefined) {
    // 끝으로 갈수록 반지름 변화 (소매 넓어짐)
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const p = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const c = curve.getPointAt(i / segs);
      const k = THREE.MathUtils.lerp(1, rEnd / r, i / segs);
      for (let j = 0; j <= 12; j++) {
        const vi = i * 13 + j;
        p.fromBufferAttribute(pos, vi).sub(c).multiplyScalar(k).add(c);
        pos.setXYZ(vi, p.x, p.y, p.z);
      }
    }
    geo.computeVertexNormals();
  }
  const mat = typeof color === 'string' ? toon(color) : color;
  return mesh(geo, mat);
}

/** 평면 모양을 얇게 돌출 */
function flat(shape: THREE.Shape, depth: number, color: string | THREE.Material): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: depth * 0.4, bevelSegments: 2, curveSegments: 10 });
  return mesh(geo, typeof color === 'string' ? toon(color) : color);
}

function placed<T extends THREE.Object3D>(o: T, p: THREE.Vector3): T {
  o.position.copy(p);
  return o;
}

function hand(skin: string, side: number): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(0.042, 16, 12), toon(skin), { scale: [1, 0.62, 1.25] }));
  g.add(mesh(new THREE.CapsuleGeometry(0.012, 0.03, 4, 8), toon(skin), { pos: [side * 0.035, 0.004, 0.022], rot: [Math.PI / 2, 0, side * 0.6] }));
  // 손가락 마디 선
  for (let i = 0; i < 3; i++) g.add(mesh(new THREE.CapsuleGeometry(0.0105, 0.035, 4, 8), toon(skin), { pos: [(i - 1) * 0.019 - side * 0.004, -0.004, 0.055], rot: [Math.PI / 2 + 0.25, 0, 0] }));
  return g;
}

// ───────────────────────── 의상별 상체 ─────────────────────────
interface Fit { shoulderY: number; shoulderR: number; waistY: number; build: number; fem: boolean }

function torsoProfile(f: Fit, extra = 1, hem = 0.82): [number, number][] {
  const b = f.build * extra;
  const s = f.shoulderY;
  return [
    [0.0, hem - 0.01],
    [0.16 * b, hem],
    [0.165 * b, hem + 0.08],
    [(f.fem ? 0.135 : 0.15) * b, f.waistY],
    [(f.fem ? 0.165 : 0.165) * b, s - 0.17],
    [f.shoulderR * b, s - 0.06],
    [f.shoulderR * 0.93 * b, s - 0.015],
    [0.12 * b, s + 0.03],
    [0.05, s + 0.05],
    [0.0, s + 0.052],
  ];
}

function vCollar(f: Fit, depth: number, color: string, z = 0.105, w = 0.07, thick = 0.016): THREE.Group {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const pts = [V(s * w, f.shoulderY + 0.035, 0.03), V(s * w * 0.75, f.shoulderY - 0.02, z * 0.85), V(s * 0.006, f.shoulderY - depth, z)];
    g.add(tube(pts, thick, color, 12));
  }
  return g;
}

function buildOutfit(look: CharacterLook, f: Fit, body: THREE.Group) {
  const c = look.color, a = look.accent;
  const S = f.shoulderY;
  const add = (m: THREE.Object3D) => body.add(m);
  const zf = 0.66; // 몸통 z 납작도
  const chestZ = 0.155 * f.build * zf + 0.006;

  const pants = (color: string) => {
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.name = s < 0 ? 'legL' : 'legR';
      leg.position.set(s * 0.075 * f.build, 0.84, 0);
      leg.add(mesh(new THREE.CylinderGeometry(0.068 * f.build, 0.058, 0.84, 14), toon(color), { pos: [0, -0.42, 0] }));
      leg.add(mesh(new THREE.SphereGeometry(0.065, 12, 8), toon('#2a2226'), { pos: [0, -0.81, 0.04], scale: [1, 0.6, 1.6] }));
      add(leg);
    }
  };

  switch (look.outfit) {
    case 'suit':
    case 'office':
    case 'jacket':
    case 'padding':
    case 'work':
    case 'cardigan':
    case 'hospital':
    case 'apron': {
      const fem = f.fem;
      const lowerColor = look.outfit === 'suit' ? shade(c, -0.05) : look.outfit === 'hospital' ? c : fem ? '#5a4a5a' : '#3a3a48';
      if (fem && (look.outfit === 'cardigan' || look.outfit === 'apron' || look.outfit === 'hospital')) {
        add(lathe([[0, 0.06], [0.24, 0.07], [0.2, 0.5], [0.15, f.waistY], [0, f.waistY + 0.01]], look.outfit === 'hospital' ? c : '#5f5068'));
      } else pants(lowerColor);

      const tex = look.outfit === 'padding' ? null : look.outfit === 'hospital' ? fabricTexture(c, 'dots', 'rgba(70,110,140,0.45)') : look.outfit === 'cardigan' ? fabricTexture(c, 'knit', 'rgba(120,90,60,0.22)') : look.outfit === 'work' ? fabricTexture(c, 'check', 'rgba(0,0,0,0.12)') : fabricTexture(c, 'plain');
      const extra = look.outfit === 'padding' ? 1.15 : look.outfit === 'jacket' || look.outfit === 'suit' ? 1.04 : 1;
      const torso = lathe(torsoProfile(f, extra, look.outfit === 'office' ? 0.86 : 0.78), tex ?? c, zf);
      add(torso);

      if (look.outfit === 'padding') {
        for (let y = 0.88; y < S - 0.05; y += 0.085) {
          const rr = (y > S - 0.18 ? 0.17 : 0.168) * f.build * extra;
          add(mesh(new THREE.TorusGeometry(rr, 0.013, 6, 40), toon(shade(c, -0.07)), { pos: [0, y, 0], rot: [Math.PI / 2, 0, 0], scale: [1, zf, 1] }));
        }
        add(mesh(new THREE.TorusGeometry(0.075, 0.03, 10, 24), toon(shade(c, 0.05)), { pos: [0, S + 0.02, 0], rot: [Math.PI / 2, 0, 0], scale: [1.1, 0.8, 1] }));
        add(mesh(new THREE.BoxGeometry(0.008, S - 0.85, 0.01), toon('#c9c2b8'), { pos: [0, (S + 0.85) / 2 - 0.02, chestZ * extra + 0.008] }));
      }
      if (look.outfit === 'suit' || look.outfit === 'jacket') {
        // 셔츠 V
        const shirt = new THREE.Shape();
        shirt.moveTo(-0.06, 0); shirt.lineTo(0.06, 0); shirt.lineTo(0, -0.2); shirt.closePath();
        add(placed(flat(shirt, 0.004, look.outfit === 'suit' ? '#f4f1ea' : a), V(0, S + 0.02, chestZ + 0.004)));
        if (look.outfit === 'suit') {
          const tie = new THREE.Shape();
          tie.moveTo(-0.013, 0); tie.lineTo(0.013, 0); tie.lineTo(0.022, -0.17); tie.lineTo(0, -0.195); tie.lineTo(-0.022, -0.17); tie.closePath();
          add(placed(flat(tie, 0.004, a), V(0, S - 0.005, chestZ + 0.011)));
          add(mesh(new THREE.SphereGeometry(0.016, 10, 8), toon(a), { pos: [0, S - 0.001, chestZ + 0.014], scale: [1.2, 0.9, 0.6] }));
        }
        // 라펠
        for (const s of [-1, 1]) {
          const lap = new THREE.Shape();
          lap.moveTo(0, 0); lap.lineTo(s * 0.05, 0.005); lap.lineTo(s * 0.075, -0.06); lap.lineTo(s * 0.02, -0.22); lap.lineTo(0, -0.21); lap.closePath();
          const m = flat(lap, 0.006, shade(c, -0.08));
          m.position.set(s * 0.058, S + 0.025, chestZ - 0.004);
          m.rotation.y = -s * 0.32;
          add(m);
        }
        for (let i = 0; i < 2; i++) add(mesh(new THREE.SphereGeometry(0.009, 8, 6), toon('#1a1418'), { pos: [0.012, S - 0.27 - i * 0.07, chestZ + 0.002] }));
        // 포켓치프
        add(mesh(new THREE.BoxGeometry(0.035, 0.018, 0.006), toon(look.outfit === 'suit' ? '#efe5cf' : shade(c, 0.1)), { pos: [-0.095 * f.build, S - 0.12, chestZ * 0.9] }));
      }
      if (look.outfit === 'office') {
        // 셔츠 칼라 + 넥타이
        for (const s of [-1, 1]) {
          const col = new THREE.Shape();
          col.moveTo(0, 0); col.lineTo(s * 0.055, 0.01); col.lineTo(s * 0.03, -0.05); col.closePath();
          const m = flat(col, 0.004, shade(c, 0.04));
          m.position.set(s * 0.012, S + 0.03, chestZ + 0.002);
          add(m);
        }
        const tie = new THREE.Shape();
        tie.moveTo(-0.012, 0); tie.lineTo(0.012, 0); tie.lineTo(0.02, -0.18); tie.lineTo(0, -0.2); tie.lineTo(-0.02, -0.18); tie.closePath();
        add(placed(flat(tie, 0.004, a), V(0, S + 0.01, chestZ + 0.008)));
        add(mesh(new THREE.BoxGeometry(0.04, 0.045, 0.004), toon(shade(c, -0.05)), { pos: [-0.08 * f.build, S - 0.13, chestZ - 0.004] }));
        // 사원증 목걸이
        add(tube([V(-0.06, S + 0.03, 0.05), V(-0.03, S - 0.12, chestZ + 0.02), V(0.035, S - 0.2, chestZ + 0.02)], 0.004, '#3a5a9a', 10));
        add(mesh(new THREE.BoxGeometry(0.05, 0.065, 0.004), toon('#f4f1ea'), { pos: [0.045, S - 0.24, chestZ + 0.03] }));
      }
      if (look.outfit === 'cardigan') {
        const inner = new THREE.Shape();
        inner.moveTo(-0.07, 0); inner.lineTo(0.07, 0); inner.lineTo(0.03, -0.32); inner.lineTo(-0.03, -0.32); inner.closePath();
        add(placed(flat(inner, 0.004, a), V(0, S + 0.02, chestZ + 0.002)));
        add(vCollar(f, 0.33, shade(c, -0.05), chestZ + 0.006, 0.075, 0.013));
        for (let i = 0; i < 4; i++) add(mesh(new THREE.SphereGeometry(0.008, 8, 6), toon('#8a6a4a'), { pos: [0.032, S - 0.12 - i * 0.07, chestZ + 0.01] }));
      }
      if (look.outfit === 'jacket') {
        add(mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 20, Math.PI), toon(shade(c, 0.06)), { pos: [0, S + 0.025, -0.01], rot: [Math.PI / 2 - 0.3, 0, Math.PI], scale: [1.2, 1, 1] }));
      }
      if (look.outfit === 'work') {
        for (const s of [-1, 1]) add(mesh(new THREE.BoxGeometry(0.07, 0.06, 0.008), toon(shade(c, -0.07)), { pos: [s * 0.075, S - 0.15, chestZ - 0.004] }));
        add(vCollar(f, 0.1, shade(c, 0.06), chestZ, 0.075, 0.016));
      }
      if (look.outfit === 'hospital') {
        add(vCollar(f, 0.12, shade(c, -0.12), chestZ, 0.06, 0.008));
        add(mesh(new THREE.TorusGeometry(0.012, 0.004, 6, 12), toon('#7aa2b4'), { pos: [0.02, S - 0.1, chestZ + 0.004] }));
      }
      if (look.outfit === 'apron') {
        add(vCollar(f, 0.08, '#f2e2c8', chestZ, 0.06, 0.012));
        const ap = new THREE.Shape();
        ap.moveTo(-0.1, 0); ap.lineTo(0.1, 0); ap.lineTo(0.14, -0.3); ap.quadraticCurveTo(0, -0.34, -0.14, -0.3); ap.closePath();
        add(placed(flat(ap, 0.004, a), V(0, S - 0.1, chestZ + 0.006)));
        add(mesh(new THREE.BoxGeometry(0.09, 0.05, 0.004), toon(shade(a, -0.1)), { pos: [0, S - 0.3, chestZ + 0.017] }));
        add(tube([V(-0.08, S - 0.1, chestZ), V(-0.05, S + 0.04, 0.03), V(0.05, S + 0.04, 0.03), V(0.08, S - 0.1, chestZ)], 0.006, a, 16));
      }
      break;
    }
    case 'hanbok_f': {
      // 치마 (가슴 위에서 퍼짐)
      add(lathe([[0, 0.02], [0.3, 0.03], [0.27, 0.35], [0.19, 0.9], [0.15, S - 0.17], [0.0, S - 0.16]], fabricTexture(a, 'plain'), 0.8));
      // 저고리 (짧음)
      add(lathe(torsoProfile(f, 1.02, S - 0.2), fabricTexture(c, 'plain'), zf));
      // 깃 + 동정
      add(vCollar(f, 0.15, shade(c, -0.18), chestZ + 0.004, 0.065, 0.016));
      add(vCollar(f, 0.15, '#fbf7ee', chestZ + 0.01, 0.06, 0.008));
      // 고름
      const knot = V(0.045, S - 0.15, chestZ + 0.02);
      add(mesh(new THREE.SphereGeometry(0.018, 10, 8), toon(a), { pos: [knot.x, knot.y, knot.z], scale: [1.4, 1, 0.7] }));
      for (const [dx, len] of [[-0.01, 0.2], [0.02, 0.15]] as const) add(tube([knot.clone(), V(knot.x + dx, knot.y - len * 0.5, knot.z + 0.015), V(knot.x + dx * 1.5, knot.y - len, knot.z + 0.005)], 0.011, a, 10));
      break;
    }
    case 'hanbok_m':
    case 'judge':
    case 'robe_staff': {
      const robeColor = c;
      const t = look.outfit === 'judge' ? fabricTexture(c, 'cloud', 'rgba(201,178,106,0.22)') : fabricTexture(c, 'plain');
      add(lathe([[0, 0.02], [0.24 * f.build, 0.03], [0.22 * f.build, 0.5], [0.17 * f.build, f.waistY], [0.18 * f.build, S - 0.17], [f.shoulderR * f.build, S - 0.06], [f.shoulderR * 0.93 * f.build, S - 0.015], [0.12 * f.build, S + 0.03], [0.05, S + 0.05], [0, S + 0.052]], t, zf));
      // 교차 깃 (오른쪽 위로)
      add(tube([V(-0.07, S + 0.035, 0.03), V(-0.02, S - 0.05, chestZ + 0.008), V(0.07, S - 0.17, chestZ + 0.002)], 0.012, look.outfit === 'judge' ? '#c9b26a' : '#fbf7ee', 14));
      add(tube([V(0.07, S + 0.035, 0.03), V(0.035, S - 0.04, chestZ + 0.006)], 0.016, look.outfit === 'judge' ? '#efe5cf' : '#fbf7ee', 10));
      if (look.outfit !== 'robe_staff') {
        // 허리띠
        add(mesh(new THREE.TorusGeometry(0.175 * f.build, 0.014, 8, 40), toon(a), { pos: [0, f.waistY + 0.02, 0], rot: [Math.PI / 2, 0, 0], scale: [1, zf + 0.04, 1] }));
      }
      const knot = V(0.06, S - 0.17, chestZ + 0.012);
      add(tube([knot.clone(), V(0.055, S - 0.32, chestZ + 0.03), V(0.06, S - 0.45, chestZ + 0.02)], 0.012, look.outfit === 'judge' ? a : shade(robeColor, -0.15), 10));
      break;
    }
    case 'robe_king': {
      const t = fabricTexture(c, 'cloud', 'rgba(217,180,74,0.28)');
      add(lathe([[0, 0.02], [0.32 * f.build, 0.03], [0.28 * f.build, 0.5], [0.2 * f.build, f.waistY], [0.2 * f.build, S - 0.17], [f.shoulderR * f.build, S - 0.06], [f.shoulderR * 0.95 * f.build, S - 0.01], [0.13 * f.build, S + 0.035], [0.05, S + 0.05], [0, S + 0.052]], t, 0.7));
      // 둥근 깃 (단령) 금테
      add(mesh(new THREE.TorusGeometry(0.105 * f.build, 0.018, 10, 32), toon('#d9b44a', { emissive: '#3a2a08' }), { pos: [0, S + 0.005, 0.01], rot: [Math.PI / 2 - 0.35, 0, 0], scale: [1, 0.95, 1] }));
      // 흉배
      const [cv, cx] = canvas(256, 256);
      cx.fillStyle = '#2a1f45'; cx.fillRect(0, 0, 256, 256);
      cx.strokeStyle = '#e8c45a'; cx.lineWidth = 10; cx.strokeRect(12, 12, 232, 232);
      cx.lineWidth = 5;
      for (let k = 0; k < 3; k++) { cx.beginPath(); cx.arc(128, 128, 92 - k * 12, 0, 7); cx.stroke(); }
      cx.fillStyle = '#e8c45a';
      cx.font = '900 110px "Noto Serif KR", "Nanum Myeongjo", serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillText('王', 128, 134);
      const badge = mesh(new THREE.PlaneGeometry(0.15 * f.build, 0.15 * f.build), toon('#ffffff', { map: tex(cv) }), { pos: [0, S - 0.17, 0.2 * f.build * 0.7 + 0.004] });
      badge.userData.noOutline = true;
      add(badge);
      // 옥대
      add(mesh(new THREE.TorusGeometry(0.205 * f.build, 0.02, 8, 40), toon('#c23b2e'), { pos: [0, f.waistY + 0.03, 0], rot: [Math.PI / 2 + 0.08, 0, 0], scale: [1, 0.72, 1] }));
      for (let k = -2; k <= 2; k++) add(mesh(new THREE.BoxGeometry(0.035, 0.03, 0.012), toon('#d9b44a', { emissive: '#3a2a08' }), { pos: [k * 0.06, f.waistY + 0.03 - Math.abs(k) * 0.008, 0.2 * f.build * 0.72 * Math.cos(k * 0.28) + 0.01], rot: [0, k * 0.3, 0] }));
      break;
    }
  }
}

// ───────────────────────── 사람 캐릭터 ─────────────────────────
/**
 * chibi = SD 체형(큰 머리·작은 몸). 망자·플레이어는 기본 SD, 염라대왕은 기본 체형.
 */
export function buildHuman(look: CharacterLook, seed = 1, chibi = true): Character {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const fem = look.gender === 'f';
  const build = look.build ?? 1;
  const height = (fem ? 1.56 : 1.66) * (look.age === 'old' ? 0.97 : 1);
  const S = height - 0.29; // 어깨 높이
  const f: Fit = { shoulderY: S, shoulderR: (fem ? 0.165 : 0.19), waistY: S - 0.42, build, fem };
  const skin = look.skin;

  buildOutfit(look, f, body);

  // 목
  body.add(mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.12, 14), toon(skin), { pos: [0, S + 0.06, 0] }));

  // 팔 (포즈별)
  const pose = look.pose ?? 'counter';
  const sleeveCol = look.outfit === 'hanbok_f' || look.outfit === 'robe_king' || look.outfit === 'judge' || look.outfit === 'hanbok_m' || look.outfit === 'robe_staff' ? look.color : look.outfit === 'apron' ? look.accent : look.color;
  const wide = look.outfit === 'robe_king' ? 0.1 : look.outfit.startsWith('hanbok') || look.outfit === 'judge' || look.outfit === 'robe_staff' ? 0.07 : look.outfit === 'padding' ? 0.06 : 0.048;
  const handsAt: THREE.Vector3[] = [];
  for (const s of [-1, 1]) {
    const sh = V(s * f.shoulderR * build * 0.92, S - 0.05, 0);
    let elbow: THREE.Vector3, wrist: THREE.Vector3;
    if (pose === 'clasp') {
      elbow = V(s * 0.2 * build, S - 0.3, 0.05);
      wrist = V(s * 0.03, S - 0.24, 0.17 * build);
    } else if (pose === 'arms') {
      elbow = V(s * 0.21 * build, S - 0.28, 0.08);
      wrist = V(-s * 0.11, S - 0.24, 0.17 * build + 0.02);
    } else if (pose === 'hold' && s === 1) {
      elbow = V(0.22 * build, S - 0.3, 0.06);
      wrist = V(0.06, S - 0.22, 0.2 * build);
    } else if (pose === 'walk') {
      elbow = V(s * 0.235 * build, S - 0.31, 0.0);
      wrist = V(s * 0.215 * build, S - 0.58, 0.05);
    } else {
      elbow = V(s * 0.23 * build, S - 0.3, 0.06);
      wrist = V(s * 0.15 * build, 1.07, 0.33);
    }
    const sleeveEnd = wrist.clone().lerp(elbow, 0.12);
    const arm = new THREE.Group();
    arm.name = s < 0 ? 'armL' : 'armR';
    arm.position.copy(sh);
    body.add(arm);
    const armAdd = (o: THREE.Object3D) => { o.position.sub(sh); arm.add(o); };
    armAdd(tube([sh, sh.clone().lerp(elbow, 0.5).add(V(s * 0.015, 0, 0)), elbow, sleeveEnd], 0.048 * build, sleeveCol, 22, wide * build));
    if (look.outfit === 'hanbok_f') {
      // 끝동
      armAdd(tube([sleeveEnd.clone().lerp(elbow, 0.08), sleeveEnd], wide * build * 1.02, look.accent, 4));
    }
    if (look.outfit === 'robe_king' || look.outfit === 'judge') {
      armAdd(tube([sleeveEnd.clone().lerp(elbow, 0.06), sleeveEnd], wide * build * 1.04, '#d9b44a', 4));
    }
    const h = hand(skin, s);
    h.position.copy(wrist).add(V(0, -0.01, 0.025));
    if (pose === 'clasp') h.rotation.set(0.3, -s * 0.9, s * 1.2);
    else if (pose === 'arms') h.rotation.set(0, -s * 1.2, 0);
    else h.rotation.set(0.1, s * 0.15, 0);
    handsAt.push(h.position.clone());
    armAdd(h);
  }

  // 걷는 캐릭터(플레이어·이승 주민)는 치맛자락 아래 발이 보이도록
  if (pose === 'walk' && !body.getObjectByName('legL')) {
    for (const s of [-1, 1]) {
      const leg = new THREE.Group();
      leg.name = s < 0 ? 'legL' : 'legR';
      leg.position.set(s * 0.08, 0.42, 0);
      leg.add(mesh(new THREE.CapsuleGeometry(0.045, 0.3, 4, 8), toon('#2a2433'), { pos: [0, -0.24, 0] }));
      leg.add(mesh(new THREE.SphereGeometry(0.065, 12, 8), toon('#1e1a22'), { pos: [0, -0.4, 0.05], scale: [1, 0.6, 1.6] }));
      body.add(leg);
    }
  }

  // 머리
  const R = fem ? 0.122 : 0.126;
  const headPivot = new THREE.Group();
  headPivot.position.set(0, S + 0.1, 0);
  body.add(headPivot);
  const head = new THREE.Group();
  head.position.set(0, R * 0.9, 0.01);
  headPivot.add(head);
  const hgeo = new THREE.SphereGeometry(R, 64, 40);
  {
    const p = hgeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ny = y / R;
      if (ny < 0) {
        const k = Math.pow(-ny, 1.7);
        x *= 1 - (fem ? 0.24 : 0.2) * k;
        z *= 1 - 0.1 * k;
        if (z > 0) z += R * 0.05 * k * (1 - Math.abs(x) / R);
        y *= fem ? 1.0 : 1.04;
      } else if (z < 0) z *= 1.06;
      x *= 0.95;
      p.setXYZ(i, x, y, z);
    }
    hgeo.computeVertexNormals();
  }
  const faceSpec = { gender: look.gender, age: look.age, skin, hair: look.hair, eyes: look.eyes, brows: look.brows, blush: look.blush, scar: look.scar, kind: 'human' as const };
  const faceMat = toon('#ffffff', { map: faceTexture(faceSpec, { expr: 'neutral' }) });
  const headMesh = mesh(hgeo, faceMat, { outlineWidth: 0.0035 });
  head.add(headMesh);
  const anim = new FaceAnim(faceMat, faceSpec);
  // 귀
  for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(R * 0.24, 12, 10), toon(skin), { pos: [s * R * 0.93, -R * 0.08, -R * 0.02], scale: [0.45, 1, 0.75] }));
  // 코
  const noseP = sp(101, 0, R * 1.0);
  head.add(mesh(new THREE.SphereGeometry(R * 0.12, 12, 10), toon(shade(skin, -0.02)), { pos: [noseP.x, noseP.y, noseP.z + R * 0.02], scale: [0.85, 0.9, 1.1], outlineWidth: 0.0015 }));

  // 머리카락
  if (look.hat !== 'jeoseung') head.add(buildHair(look.hairStyle, look.hair, R, seed));
  else {
    head.add(buildHair('short', look.hair, R, seed));
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.SphereGeometry(R * 1.16, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), toon('#1d1a2e'), { scale: [1, 1.1, 1.02] }));
    hat.add(mesh(new THREE.CylinderGeometry(R * 1.17, R * 1.19, R * 0.28, 32, 1, true), toon('#26223a', { side: THREE.DoubleSide })));
    hat.add(mesh(new THREE.TorusGeometry(R * 1.18, R * 0.035, 6, 32), toon('#c9b26a'), { rot: [Math.PI / 2, 0, 0], pos: [0, -R * 0.12, 0] }));
    hat.add(mesh(new THREE.CylinderGeometry(R * 0.2, R * 0.2, R * 0.05, 20), toon('#c9b26a', { emissive: '#3a2a08' }), { pos: [0, R * 0.35, R * 1.08], rot: [Math.PI / 2 - 0.3, 0, 0] }));
    hat.position.y = R * 0.32;
    head.add(hat);
  }

  // 수염
  if (look.mustache) {
    for (const s of [-1, 1]) {
      const pts = [sp(108, s * 3, R * 1.08), sp(110, s * 16, R * 1.06), sp(118, s * 26, R * 1.0)];
      head.add(mesh(lockGeometry(pts, R * 0.18, R * 0.07), toon(look.age === 'old' && look.outfit !== 'robe_king' ? '#d8d2ca' : shade(look.hair, 0.02)), { outlineWidth: 0.002 }));
    }
  }
  if (look.beard === 'goatee' || look.beard === 'full') {
    const bc = look.age === 'old' && look.outfit !== 'robe_king' ? '#dcd6ce' : shade(look.hair, 0.04);
    const count = look.beard === 'full' ? 9 : 3;
    for (let i = 0; i < count; i++) {
      const phi = (i - (count - 1) / 2) * (look.beard === 'full' ? 13 : 9);
      const start = sp(look.beard === 'full' ? 112 : 128, phi, R * 1.02);
      const len = look.beard === 'full' ? R * (2.2 - Math.abs(phi) / 70) : R * 0.9;
      const pts = [start, start.clone().add(V(phi * 0.0003, -len * 0.4, R * 0.25)), start.clone().add(V(phi * 0.0006, -len, R * 0.18))];
      head.add(mesh(lockGeometry(pts, R * (look.beard === 'full' ? 0.42 : 0.3), R * 0.14), toon(bc), { outlineWidth: 0.002 }));
    }
  }
  if (look.glasses) {
    const gm = toon('#2a2024');
    for (const s of [-1, 1]) {
      const e = sp(92, s * 21, R * 1.12);
      head.add(mesh(new THREE.TorusGeometry(R * 0.22, R * 0.022, 6, 24), gm, { pos: [e.x, e.y, e.z], rot: [0, s * 0.35, 0], scale: [1.15, 0.85, 1] }));
      head.add(tube([sp(92, s * 42, R * 1.08), sp(92, s * 75, R * 1.04), sp(95, s * 95, R * 1.02)], R * 0.018, gm, 6));
    }
    head.add(tube([sp(91, -8, R * 1.13), sp(89, 0, R * 1.15), sp(91, 8, R * 1.13)], R * 0.018, gm, 6));
  }
  if (look.earrings) for (const s of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(R * 0.06, 8, 6), toon('#e8c45a', { emissive: '#4a3a10' }), { pos: [s * R * 0.96, -R * 0.35, 0] }));

  // 소품
  if (look.prop === 'dog') {
    const dog = buildDog();
    dog.root.scale.setScalar(0.85);
    dog.root.position.set(0.0, S - 0.42, 0.2);
    body.add(dog.root);
    extraUpdates.set(root, dog);
  } else if (look.prop === 'envelope') {
    const env = new THREE.Group();
    env.add(mesh(new THREE.BoxGeometry(0.15, 0.09, 0.012), toon('#efe0c0')));
    env.add(mesh(new THREE.BoxGeometry(0.03, 0.09, 0.014), toon('#b3261e'), { pos: [0.04, 0, 0] }));
    env.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), toon('#d9b44a', { emissive: '#4a3a08' }), { pos: [-0.03, 0.06, 0.0], rot: [Math.PI / 2, 0, 0] }));
    env.position.copy(handsAt[1]).add(V(-0.02, 0.05, 0.03));
    env.rotation.set(-0.3, 0, 0.2);
    body.add(env);
  } else if (look.prop === 'phone') {
    body.add(mesh(new THREE.BoxGeometry(0.06, 0.12, 0.008), toon('#1a1a22'), { pos: [handsAt[1].x, handsAt[1].y + 0.05, handsAt[1].z], rot: [-0.6, 0, 0] }));
  }

  // 땀방울
  const sweat = new THREE.Group();
  const drop = new THREE.SphereGeometry(R * 0.08, 12, 10);
  drop.translate(0, -R * 0.03, 0);
  const sweatMat = toon('#bfe6ff', { transparent: true, opacity: 0.9, emissive: '#3a6a8a' });
  for (let i = 0; i < 3; i++) {
    const p = sp(60 + i * 12, 55 + i * 10, R * 1.12);
    const d = mesh(drop, sweatMat, { pos: [p.x, p.y, p.z], scale: [0.8, 1.3, 0.8] });
    d.userData.base = p.clone();
    sweat.add(d);
  }
  sweat.visible = false;
  head.add(sweat);

  outlineAll(root, 0.0045);
  if (chibi) {
    // SD 비율: 몸 전체를 줄이고 머리를 키운다 (목 높이 기준)
    root.scale.setScalar(0.7);
    headPivot.scale.setScalar(1.62);
    headPivot.position.y -= 0.05;
  }

  let suspicion = 0;
  let baseExpr: Expression = 'neutral';
  const phase = Math.random() * 10;
  const ch: Character = {
    root, look, kind: 'human',
    setExpression(e) { baseExpr = e; anim.expr = e; },
    setSuspicion(s) {
      suspicion = s;
      anim.expr = s >= 70 ? 'panic' : s >= 40 ? 'nervous' : baseExpr;
      sweat.visible = s >= 40;
      sweat.children.forEach((c, i) => (c.visible = s >= 40 + i * 15));
    },
    talk(ms = 1400) { anim.talkUntil = performance.now() / 1000 + ms / 1000; },
    update(t, dt) {
      const tt = performance.now() / 1000;
      anim.apply(tt);
      const breath = Math.sin(t * 1.6 + phase);
      body.scale.y = 1 + breath * 0.006;
      headPivot.rotation.z = Math.sin(t * 0.7 + phase) * 0.03 + (suspicion > 60 ? Math.sin(t * 22) * 0.008 : 0);
      headPivot.rotation.x = Math.sin(t * 0.5 + phase) * 0.02 - (suspicion > 40 ? 0.06 : 0);
      headPivot.rotation.y = Math.sin(t * 0.37 + phase) * 0.06;
      if (sweat.visible) sweat.children.forEach((c, i) => {
        const base = c.userData.base as THREE.Vector3;
        const k = ((t * 0.5 + i * 0.33) % 1);
        c.position.set(base.x, base.y - k * R * 0.5, base.z);
      });
      extraUpdates.get(root)?.update(t, dt);
    },
    headWorld() { return headMesh.getWorldPosition(new THREE.Vector3()); },
    dispose() { disposeTree(root); },
    setMotion(kind, phase, amount = 1) {
      const aL = body.getObjectByName('armL'), aR = body.getObjectByName('armR');
      const lL = body.getObjectByName('legL'), lR = body.getObjectByName('legR');
      const sw = Math.sin(phase);
      let arm = 0, leg = 0, lean = 0, raise = 0;
      if (kind === 'walk') { arm = 0.55; leg = 0.55; lean = 0.04; }
      else if (kind === 'run') { arm = 1.0; leg = 0.9; lean = 0.16; }
      else if (kind === 'jump') { raise = 1; }
      else if (kind === 'float') { arm = 0.12; leg = 0.08; lean = 0.08; raise = 0.25; }
      arm *= amount; leg *= amount;
      if (aL) { aL.rotation.x = sw * arm - raise * 0.6; aL.rotation.z = -raise * 0.9; }
      if (aR) { aR.rotation.x = -sw * arm - raise * 0.6; aR.rotation.z = raise * 0.9; }
      if (lL) lL.rotation.x = -sw * leg + (kind === 'jump' ? -0.5 : 0);
      if (lR) lR.rotation.x = sw * leg + (kind === 'jump' ? 0.3 : 0);
      body.rotation.x = lean;
      if (kind === 'float') headPivot.rotation.z += Math.sin(phase * 0.5) * 0.01;
    },
    setGhost(k) {
      root.traverse((c) => {
        const m = c as THREE.Mesh;
        if (!m.isMesh) return;
        if (c.name === '__outline') { c.visible = k < 0.55; return; }
        if (!m.userData.ownMat) {
          m.material = (m.material as THREE.Material).clone();
          if ((m.material as THREE.MeshToonMaterial).isMeshToonMaterial) addRim(m.material as THREE.MeshToonMaterial);
          m.userData.ownMat = true;
          m.userData.baseEmissive = ((m.material as THREE.MeshToonMaterial).emissive ?? new THREE.Color(0)).clone();
        }
        const mat = m.material as THREE.MeshToonMaterial;
        if (!mat.isMeshToonMaterial) return;
        mat.transparent = k > 0.01;
        mat.opacity = 1 - 0.5 * k;
        mat.depthWrite = k < 0.5;
        mat.emissive.copy(m.userData.baseEmissive as THREE.Color).lerp(new THREE.Color('#7a9aff'), 0.55 * k);
      });
      let aura = root.getObjectByName('aura') as THREE.Sprite | undefined;
      if (!aura) { this.setTranslucent?.(true); aura = root.getObjectByName('aura') as THREE.Sprite; }
      aura.visible = k > 0.02;
      (aura.material as THREE.SpriteMaterial).opacity = 0.65 * k;
    },
    setTranslucent(on) {
      let aura = root.getObjectByName('aura') as THREE.Sprite | undefined;
      if (!aura) {
        aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraTexture(), color: '#a8c8ff', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
        aura.name = 'aura';
        aura.scale.set(1.3, 2.4, 1);
        aura.position.y = 1.1;
        root.add(aura);
      }
      aura.visible = on;
    },
  };
  return ch;
}

let auraTex: THREE.Texture | null = null;
function auraTexture() {
  if (auraTex) return auraTex;
  const [c, ctx] = canvas(128, 256);
  const g = ctx.createRadialGradient(64, 128, 4, 64, 128, 120);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 256);
  auraTex = tex(c);
  return auraTex;
}

const extraUpdates = new WeakMap<THREE.Object3D, Character>();

export function disposeTree(root: THREE.Object3D) {
  root.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && m.name !== '__outline') m.geometry?.dispose();
  });
}

// ───────────────────────── 강아지 ─────────────────────────
export function buildDog(): Character {
  const root = new THREE.Group();
  const fur = '#d7a66a', light = '#f3dcb8';
  const body = mesh(new THREE.SphereGeometry(0.09, 20, 14), toon(fur), { scale: [0.9, 0.85, 1.25] });
  root.add(body);
  root.add(mesh(new THREE.SphereGeometry(0.06, 14, 10), toon(light), { pos: [0, -0.01, 0.07], scale: [0.9, 1, 0.8] }));
  const headG = new THREE.Group();
  headG.position.set(0, 0.1, 0.06);
  root.add(headG);
  const R = 0.075;
  const faceSpec = { gender: 'm' as const, age: 'young' as const, skin: fur, hair: fur, kind: 'dog' as const };
  const fm = toon('#ffffff', { map: faceTexture(faceSpec, { expr: 'happy' }) });
  headG.add(mesh(new THREE.SphereGeometry(R, 32, 24), fm, { scale: [1.05, 0.95, 0.95] }));
  headG.add(mesh(new THREE.SphereGeometry(R * 0.45, 14, 10), toon(light), { pos: [0, -R * 0.3, R * 0.8], scale: [1.1, 0.75, 0.9] }));
  headG.add(mesh(new THREE.SphereGeometry(R * 0.15, 10, 8), toon('#2a1c20'), { pos: [0, -R * 0.12, R * 1.18] }));
  const ears: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(R * 0.5, 12, 10), toon('#a8743e'), { pos: [s * R * 0.85, R * 0.1, -R * 0.1], scale: [0.4, 1.1, 0.8], rot: [0, 0, s * 0.4] });
    ears.push(e);
    headG.add(e);
  }
  for (const s of [-1, 1]) root.add(mesh(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), toon(fur), { pos: [s * 0.05, -0.07, 0.07] }));
  const tail = mesh(new THREE.CapsuleGeometry(0.015, 0.07, 4, 8), toon(fur), { pos: [0, 0.03, -0.11], rot: [-0.8, 0, 0] });
  root.add(tail);
  const anim = new FaceAnim(fm, faceSpec);
  anim.expr = 'happy';
  outlineAll(root, 0.004);
  return {
    root, look: {} as CharacterLook, kind: 'dog',
    setExpression() {}, setSuspicion() {}, talk() {},
    update(t) {
      anim.apply(performance.now() / 1000);
      tail.rotation.z = Math.sin(t * 14) * 0.6;
      headG.rotation.z = Math.sin(t * 1.3) * 0.12;
      ears.forEach((e, i) => (e.rotation.x = Math.sin(t * 3 + i) * 0.1));
    },
    headWorld() { return headG.getWorldPosition(new THREE.Vector3()); },
    dispose() { disposeTree(root); },
  };
}

// ───────────────────────── 귀여운 유령 ─────────────────────────
export function buildGhost(seed = 0, scale = 1): Character {
  const root = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 24; i >= 0; i--) {
    const t = i / 24;
    const y = 0.2 - t * 0.42;
    const r = t < 0.45 ? Math.sin((t / 0.45) * Math.PI * 0.5) * 0.15 : 0.15 + (t - 0.45) * 0.09;
    pts.push(new THREE.Vector2(Math.max(0.001, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 40);
  // 아랫단 물결
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    if (y < -0.12) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      p.setY(i, y + Math.sin(a * 5) * 0.03 * ((-0.12 - y) / 0.1));
    }
  }
  geo.computeVertexNormals();
  const spec = { gender: 'm' as const, age: 'young' as const, skin: '#f6f2ff', hair: '#ffffff', kind: 'ghost' as const };
  const fm = toon('#ffffff', { map: faceTexture(spec, { expr: 'smile' }), transparent: true, opacity: 0.94, emissive: '#9a90c8', emissiveIntensity: 0.75 });
  const body = mesh(geo, fm);
  root.add(body);
  for (const s of [-1, 1]) root.add(mesh(new THREE.SphereGeometry(0.045, 12, 10), toon('#f2eeff', { transparent: true, opacity: 0.9, emissive: '#9a90c8', emissiveIntensity: 0.75 }), { pos: [s * 0.17, 0.0, 0.02], scale: [0.7, 1, 0.8] }));
  root.scale.setScalar(scale);
  const anim = new FaceAnim(fm, spec);
  anim.expr = 'smile';
  outlineAll(root, 0.006, '#4a3a6a');
  const ph = seed * 1.7;
  return {
    root, look: {} as CharacterLook, kind: 'ghost',
    setExpression(e) { anim.expr = e; }, setSuspicion() {}, talk(ms = 1200) { anim.talkUntil = performance.now() / 1000 + ms / 1000; },
    update(t) {
      anim.apply(performance.now() / 1000);
      body.rotation.z = Math.sin(t * 1.4 + ph) * 0.08;
      root.children[0].position.y = Math.sin(t * 2 + ph) * 0.03;
    },
    headWorld() { return body.getWorldPosition(new THREE.Vector3()); },
    dispose() { disposeTree(root); },
  };
}

// ───────────────────────── 저승 직원 (도깨비) ─────────────────────────
export function buildDokkaebi(): Character {
  const root = new THREE.Group();
  const skin = '#cfc3ec';
  const body = new THREE.Group();
  root.add(body);
  // 한복 몸통 (짤막)
  body.add(lathe([[0, 0], [0.2, 0.01], [0.2, 0.2], [0.16, 0.42], [0.08, 0.5], [0, 0.505]], fabricTexture('#8fb3d9', 'plain'), 0.85));
  body.add(tube([V(-0.07, 0.49, 0.03), V(-0.01, 0.42, 0.13), V(0.07, 0.33, 0.14)], 0.015, '#fbf7ee', 10));
  body.add(tube([V(0.06, 0.32, 0.15), V(0.05, 0.22, 0.17)], 0.012, '#c23b2e', 6));
  const R = 0.17;
  const head = new THREE.Group();
  head.position.set(0, 0.66, 0.02);
  body.add(head);
  const spec = { gender: 'm' as const, age: 'young' as const, skin, hair: '#6a5a9a', kind: 'dokkaebi' as const };
  const fm = toon('#ffffff', { map: faceTexture(spec, { expr: 'smile' }) });
  head.add(mesh(new THREE.SphereGeometry(R, 40, 28), fm, { scale: [1.08, 0.95, 1] }));
  for (const s of [-1, 1]) {
    head.add(mesh(new THREE.ConeGeometry(R * 0.16, R * 0.45, 12), toon('#e8b46a'), { pos: [s * R * 0.45, R * 0.9, 0], rot: [0, 0, -s * 0.35] }));
    head.add(mesh(new THREE.SphereGeometry(R * 0.32, 12, 10), toon(skin), { pos: [s * R * 1.05, R * 0.05, -R * 0.1], scale: [0.35, 0.8, 1], rot: [0, 0, -s * 0.5] }));
  }
  head.add(mesh(new THREE.SphereGeometry(R * 0.12, 10, 8), toon('#bfaee6'), { pos: [0, -R * 0.12, R * 0.98] }));
  // 장부
  const book = new THREE.Group();
  book.add(mesh(new THREE.BoxGeometry(0.2, 0.26, 0.04), toon('#6a3a2a')));
  book.add(mesh(new THREE.BoxGeometry(0.19, 0.25, 0.042), toon('#efe5cf'), { pos: [0.006, 0, 0] }));
  book.position.set(0.0, 0.32, 0.2);
  book.rotation.set(-0.3, 0, 0.1);
  body.add(book);
  for (const s of [-1, 1]) body.add(tube([V(s * 0.17, 0.42, 0), V(s * 0.19, 0.32, 0.08), V(s * 0.08, 0.3, 0.2)], 0.045, '#8fb3d9', 10));
  for (const s of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), toon(skin), { pos: [s * 0.08, 0.3, 0.23] }));
  const anim = new FaceAnim(fm, spec);
  anim.expr = 'smile';
  outlineAll(root, 0.006);
  return {
    root, look: {} as CharacterLook, kind: 'dokkaebi',
    setExpression(e) { anim.expr = e; }, setSuspicion() {}, talk(ms = 1200) { anim.talkUntil = performance.now() / 1000 + ms / 1000; },
    update(t) {
      anim.apply(performance.now() / 1000);
      body.position.y = Math.abs(Math.sin(t * 2.2)) * 0.02;
      head.rotation.z = Math.sin(t * 1.1) * 0.08;
    },
    headWorld() { return head.getWorldPosition(new THREE.Vector3()); },
    dispose() { disposeTree(root); },
  };
}

// ───────────────────────── 염라대왕 ─────────────────────────
export function buildYeomra(look: CharacterLook): Character {
  const ch = buildHuman(look, 7, false);
  // 면류관
  const head = ch.root.getObjectByName('hair')?.parent as THREE.Group;
  const R = 0.112;
  const crown = new THREE.Group();
  crown.add(mesh(new THREE.CylinderGeometry(R * 0.95, R * 1.05, R * 0.75, 32), toon('#1a1624'), { pos: [0, R * 0.95, -R * 0.05] }));
  crown.add(mesh(new THREE.TorusGeometry(R * 1.0, R * 0.05, 6, 32), toon('#d9b44a', { emissive: '#4a3a08' }), { pos: [0, R * 0.65, -R * 0.05], rot: [Math.PI / 2, 0, 0] }));
  crown.add(mesh(new THREE.TorusGeometry(R * 0.96, R * 0.04, 6, 32), toon('#d9b44a', { emissive: '#4a3a08' }), { pos: [0, R * 1.3, -R * 0.05], rot: [Math.PI / 2, 0, 0] }));
  const board = mesh(new THREE.BoxGeometry(R * 2.9, R * 0.1, R * 1.9), toon('#1d1828'), { pos: [0, R * 1.42, 0], rot: [0.08, 0, 0] });
  crown.add(board);
  crown.add(mesh(new THREE.BoxGeometry(R * 2.95, R * 0.04, R * 1.95), toon('#d9b44a', { emissive: '#4a3a08' }), { pos: [0, R * 1.36, 0], rot: [0.08, 0, 0] }));
  // 구슬 줄 (앞·뒤)
  const beadMats = [toon('#c23b2e', { emissive: '#3a0a08' }), toon('#4fae8a', { emissive: '#0a3a28' }), toon('#e8c45a', { emissive: '#4a3a08' })];
  const bead = new THREE.SphereGeometry(R * 0.075, 8, 6);
  const strands: THREE.Group[] = [];
  for (const zs of [1, -1]) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * R * 0.33;
      const strand = new THREE.Group();
      strand.position.set(x, R * 1.36 + zs * 0.08 * R, zs * R * 0.95);
      for (let k = 0; k < 6; k++) strand.add(mesh(bead, beadMats[(i + k) % 3], { pos: [0, -k * R * 0.17 - R * 0.06, 0], noOutline: true }));
      crown.add(strand);
      strands.push(strand);
    }
  }
  crown.position.y = R * 0.05;
  head.add(crown);
  outlineAll(crown, 0.004);
  const baseUpdate = ch.update;
  ch.update = (t, dt) => {
    baseUpdate(t, dt);
    strands.forEach((s, i) => (s.rotation.x = Math.sin(t * 1.8 + i * 0.4) * 0.06));
  };
  ch.setExpression('smile');
  return ch;
}

export function buildCharacter(look: CharacterLook, seed = 1): Character {
  return buildHuman(look, seed);
}
