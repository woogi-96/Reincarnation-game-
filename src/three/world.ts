import * as THREE from 'three';
import { dressPerimeter } from './dress';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { CharacterLook, Verdict } from '../data/types';
import { MERCHANT_LOOK, SELF_HUMAN_LOOK, YEOMRA_LOOK } from '../data/days';
import { buildBlossomTree, buildBooth, buildGate, buildHall, buildLantern, buildStoneLantern, buildThrone } from './architecture';
import { ISEUNG_HOUSES, ISEUNG_STALLS, ISEUNG_TREES, OFFICE_PROPS, OFFICE_ROOMS, OFFICE_WALLS, buildMagicGate, buildOffice, animateItem, buildAfterGate, buildCourt, buildDoorway, buildHeaven, buildHell, buildIseung, buildItem, buildReborn, buildShop } from './maps';
import { LIVING, SETS, SHOP } from '../data/world';
import { buildDokkaebi, buildGhost, buildHuman, buildYeomra, type Character } from './character';
import type { Expression } from './face';
import { mesh, toon } from './materials';
import { PaintShader } from './post';
import { canvas, hanjiTexture, irworobongdoTexture, mountainTexture, paperGrainTexture, rng, skyTexture, softSprite, stoneTexture, tex } from './textures';

export type ShotName = 'title' | 'memo' | 'play' | 'dayEnd' | 'ending' | 'explore' | 'decorate';
export type MapKey = 'iseung' | 'jeoseung' | 'court' | 'shop' | 'heaven' | 'reborn' | 'hell' | 'office';
export type Mood = 'night' | 'dawn' | 'hell' | 'gray';

interface Shot { pos: THREE.Vector3; target: THREE.Vector3; fov: number; centerY: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const THRONE_POS = V(-7.5, 0, -2.5);
export const COURT = V(60, 0, 0);
const ORIGIN: Record<MapKey, THREE.Vector3> = { jeoseung: V(0, 0, 0), court: COURT, shop: V(120, 0, 0), iseung: V(200, 0, 0), heaven: V(280, 0, 0), reborn: V(340, 0, 0), hell: V(400, 0, 0), office: V(460, 0, 0) };
/** SD 망자가 창구 카운터 위로 보이도록 서는 발판 높이 */
const BOOTH_STEP = 0.3;

function shotFor(name: ShotName, aspect: number): Shot {
  const portrait = aspect < 0.8;
  switch (name) {
    case 'title':
      return portrait
        ? { pos: V(0.3, 1.45, 0.6), target: V(0, 3.7, -9), fov: 64, centerY: 0.44 }
        : { pos: V(1.5, 1.7, -0.5), target: V(0, 2.9, -9), fov: 46, centerY: 0.5 };
    case 'memo':
      return portrait
        ? { pos: V(-4.7, 2.15, -2.35), target: V(-7.6, 1.9, -2.5), fov: 52, centerY: 0.24 }
        : { pos: V(-3.0, 2.0, -1.3), target: V(-7.5, 1.7, -2.6), fov: 44, centerY: 0.5 };
    case 'dayEnd':
      return portrait
        ? { pos: V(-5.2, 2.1, -2.3), target: V(-7.6, 1.95, -2.5), fov: 50, centerY: 0.24 }
        : { pos: V(-3.6, 2.0, -1.6), target: V(-7.5, 1.8, -2.5), fov: 40, centerY: 0.5 };
    case 'play':
      return portrait
        ? { pos: V(0, 1.6, 1.6).add(COURT), target: V(0, 1.47, 0).add(COURT), fov: 56, centerY: 0.26 }
        : { pos: V(0, 1.6, 2.6).add(COURT), target: V(0, 1.4, 0).add(COURT), fov: 42, centerY: 0.5 };
    case 'decorate':
      return { pos: V(0, portrait ? 11.5 : 9, portrait ? 6.5 : 7.5).add(COURT), target: V(0, 0, -1.2).add(COURT), fov: portrait ? 60 : 50, centerY: portrait ? 0.42 : 0.5 };
    case 'explore':
      return { pos: V(0, 4, 6), target: V(0, 1, 0), fov: portrait ? 56 : 50, centerY: 0.5 };
    case 'ending':
      return portrait
        ? { pos: V(0.5, 1.3, -1.6), target: V(0, 2.6, -12), fov: 60, centerY: 0.45 }
        : { pos: V(1.2, 1.4, -1.4), target: V(0, 2.4, -12), fov: 46, centerY: 0.5 };
  }
}

interface Effect { update(t: number, dt: number): boolean; kill?: () => void }

export type InteractKind = 'room' | 'soul' | 'orb' | 'booth' | 'yeomra' | 'staff' | 'ghost' | 'portal' | 'roster' | 'decorate' | 'merchant' | 'living' | 'evidence' | 'afterSoul' | 'task' | 'guide';
export interface Interactable { id: string; kind: InteractKind; label: string; x: number; z: number; r: number }
export interface OrbSpec { id: string; x: number; z: number; color: string }
export interface CoinSpec { id: string; x: number; z: number }

/** 맵별 이동 구역·장애물 (맵 원점 기준 좌표) */
interface MapDefT { bounds: { x0: number; x1: number; z0: number; z1: number }; rects: [number, number, number, number][]; circles: [number, number, number][] }
const MAP_DEF: Record<MapKey, MapDefT> = {
  jeoseung: {
    bounds: { x0: -8.6, x1: 6.8, z0: -8.1, z1: 2.7 },
    rects: [[-1.4, 0.12, 1.4, 0.82], [-9.4, -3.9, -5.85, -1.15]],
    circles: [...[-2.5, -6.7].flatMap((z) => [[-2.6, z, 0.45], [2.6, z, 0.45]] as [number, number, number][]), [5.5, -6, 0.6], [-5.85, -7.9, 0.3], [-2.95, -7.9, 0.3]],
  },
  court: { bounds: { x0: -6.0, x1: 6.0, z0: -5.3, z1: 4.6 }, rects: [[-1.4, 0.12, 1.4, 0.82]], circles: [] },
  shop: { bounds: { x0: -5.0, x1: 5.0, z0: -4.1, z1: 3.8 }, rects: [[-1.8, -2.7, 1.8, -1.7], [-4.6, -5.0, -1.8, -4.1], [1.8, -5.0, 4.6, -4.1]], circles: [] },
  heaven: { bounds: { x0: -8, x1: 8, z0: -8, z1: 4.4 }, rects: [], circles: [[-3.6, -4.4, 2.2], [2.6, -3.6, 3.1], [-6.4, -1.2, 0.5], [6.6, 1.4, 0.5], [-1.2, -7.2, 0.5]] },
  reborn: { bounds: { x0: -6.4, x1: 6.4, z0: -6.6, z1: 4.6 }, rects: [-1, 1].flatMap((s) => [0, 1, 2].map((r) => [s * 3.3 - 1.25, -1.5 + r * 1.9, s * 3.3 + 1.25, -0.9 + r * 1.9] as [number, number, number, number])), circles: [[0, -6.2, 0.5]] },
  hell: { bounds: { x0: -7.6, x1: 7.6, z0: -7.9, z1: 4.4 }, rects: [[-13, -3.75, -0.85, -1.45], [0.85, -3.75, 13, -1.45], [-3.6, -7.8, 1.6, -5.0]], circles: [[-7, -5, 0.5], [7, -5, 0.5], [-7, 1, 0.5], [7, 1, 0.5]] },
  iseung: {
    bounds: { x0: -17.6, x1: 16.5, z0: -9.6, z1: 17 },
    rects: [
      ...ISEUNG_HOUSES.map((h) => [h.x - h.w / 2 - 0.3, h.z - h.d / 2 - 0.3, h.x + h.w / 2 + 0.3, h.z + h.d / 2 + 0.3] as [number, number, number, number]),
      ...ISEUNG_STALLS.map(([x, z]) => [x - 0.95, z - 0.55, x + 0.95, z + 0.55] as [number, number, number, number]),
      [-40, 8.4, 3.0, 12.6], [5.0, 8.4, 40, 12.6], [-16, -10.6, 16, -9.9],
    ],
    circles: [
      ...ISEUNG_TREES.map(([x, z, k]) => [x, z, 0.5 * k] as [number, number, number]),
      [-14.5, -9.5, 3.0], [-12, 1.8, 0.5], [12.5, -2.8, 0.5],
      ...([[-13, -2.2], [-6.5, 2.2], [-1.4, -2.2], [5.0, 2.2], [10.4, 1.0], [8.0, 7.6]] as [number, number][]).map(([x, z]) => [x, z, 0.4] as [number, number, number]),
      [-17.2, -1.5, 0.35], [-17.2, 1.5, 0.35],
    ],
  },
  office: { bounds: { x0: -11.7, x1: 11.7, z0: -7.7, z1: 7.7 }, rects: OFFICE_WALLS, circles: OFFICE_PROPS },
};
/** 맵 이동 관문 (맵 원점 기준) */
const PORTALS: { map: MapKey; id: string; label: string; x: number; z: number; r: number; to: MapKey; spawn: [number, number, number] }[] = [
  { map: 'jeoseung', id: 'to-iseung', label: '이승 관문 열기', x: -4.4, z: -6.9, r: 1.4, to: 'iseung', spawn: [-10.6, 0, Math.PI / 2] },
  { map: 'jeoseung', id: 'to-office', label: '관청 본관 들어가기', x: 6.3, z: 0.6, r: 1.1, to: 'office', spawn: [-10.4, 0, Math.PI / 2] },
  { map: 'office', id: 'to-jeo-5', label: '마당으로 나가기', x: -11.2, z: 0, r: 1.1, to: 'jeoseung', spawn: [5.4, 0.6, -Math.PI / 2] },
  { map: 'jeoseung', id: 'to-shop', label: '구름당(상점) 들어가기', x: 6.4, z: -3.5, r: 1.1, to: 'shop', spawn: [0, 3.0, Math.PI] },
  { map: 'jeoseung', id: 'to-court', label: '나의 재판장 들어가기', x: -8.2, z: -6.4, r: 1.1, to: 'court', spawn: [4.2, 3.8, Math.PI] },
  { map: 'iseung', id: 'to-jeo-1', label: '저승 관문 열기', x: -16.4, z: 0, r: 1.5, to: 'jeoseung', spawn: [-4.4, -5.8, Math.PI] },
  { map: 'shop', id: 'to-jeo-2', label: '마당으로 나가기', x: 0, z: 3.6, r: 1.0, to: 'jeoseung', spawn: [5.6, -3.5, -Math.PI / 2] },
  { map: 'court', id: 'to-jeo-3', label: '마당으로 나가기', x: 4.5, z: 4.4, r: 1.1, to: 'jeoseung', spawn: [-7.4, -6.0, Math.PI / 2] },
  { map: 'jeoseung', id: 'to-reborn', label: '來世門 · 사후세계로', x: 4.2, z: -7.4, r: 1.2, to: 'reborn', spawn: [0, 3.4, Math.PI] },
  { map: 'reborn', id: 'to-heaven', label: '구름다리 · 천국으로', x: 5.2, z: -4.2, r: 1.2, to: 'heaven', spawn: [0, 3.2, Math.PI] },
  { map: 'reborn', id: 'to-hell', label: '붉은 계단 · 지옥 교화원으로', x: -5.2, z: -4.2, r: 1.2, to: 'hell', spawn: [0, 3.2, Math.PI] },
  { map: 'reborn', id: 'to-jeo-4', label: '저승 마당으로', x: -5.6, z: 2.4, r: 1.2, to: 'jeoseung', spawn: [4.2, -6.4, Math.PI] },
  { map: 'heaven', id: 'to-reborn-1', label: '환생 대기소로', x: -7.0, z: 2.2, r: 1.2, to: 'reborn', spawn: [4.2, -3.2, Math.PI] },
  { map: 'hell', id: 'to-reborn-2', label: '환생 대기소로', x: 6.8, z: 3.0, r: 1.2, to: 'reborn', spawn: [-4.2, -3.2, Math.PI] },
];
const SEAT = V(0, 0, 1.35);
const GUIDE_POS: Record<'heaven' | 'reborn' | 'hell', [number, number]> = { heaven: [-1.6, 1.6], reborn: [2.4, 2.4], hell: [2.8, 1.2] };
/** 사후세계 주민 자리 (맵 원점 기준) */
const AFTER_SLOTS: Record<'heaven' | 'reborn' | 'hell', [number, number][]> = {
  heaven: [[-1.2, -1.0], [0.8, 0.6], [-5.0, -2.6], [5.6, -0.4], [-2.8, 1.4], [3.0, 1.6], [-6.0, 0.8], [6.4, -2.6], [0.0, -2.4], [-4.4, 2.8], [4.6, 3.0], [1.6, -0.9]],
  reborn: [[-3.3, -0.65], [-2.4, -0.65], [3.3, -0.65], [2.4, 1.25], [-3.3, 3.15], [4.2, 1.25], [-4.2, 1.25], [3.3, 3.15], [-1.4, -3.8], [1.4, -3.8], [0, 2.0], [-2.4, 3.15]],
  hell: [[-3.0, -4.6], [-0.6, -4.4], [1.6, -4.6], [-4.6, 0.2], [4.4, 0.4], [-2.0, 1.6], [2.0, 1.8], [5.6, -0.8], [-5.6, -0.8], [0, 2.6], [3.4, -4.2], [-4.6, 2.6]],
};

export class World {
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  jeo = new THREE.Group();
  camera = new THREE.PerspectiveCamera(45, 1, 0.05, 400);
  composer!: EffectComposer;
  paint!: ShaderPass;
  bloom!: UnrealBloomPass;
  clock = new THREE.Clock();
  container!: HTMLElement;
  shotName: ShotName = 'title';
  shot!: Shot;
  camFrom = { pos: V(0, 0, 0), target: V(0, 0, 0), fov: 45, centerY: 0.5 };
  camTo!: Shot;
  camT = 1;
  shake = 0;
  soul: Character | null = null;
  soulState: { mode: 'enter' | 'idle' | 'exit'; t: number; verdict?: Verdict | 'timeout' } = { mode: 'idle', t: 0 };
  ambient: Character[] = [];
  ghosts: { ch: Character; path: (t: number) => THREE.Vector3 }[] = [];
  yeomra!: Character;
  staff!: Character;
  selfChar: Character | null = null;
  effects: Effect[] = [];
  sky!: THREE.Mesh;
  skyMat!: THREE.ShaderMaterial;
  mood: Mood = 'night';
  moodK = 0;
  fireflies!: THREE.Points;
  mist: THREE.Sprite[] = [];
  lanternLights: THREE.PointLight[] = [];
  boothStamp!: THREE.Group;
  stampAnim = -1;
  stampColor = new THREE.Color();
  hemi!: THREE.HemisphereLight;
  moon!: THREE.DirectionalLight;
  running = false;
  reduced = false;
  portraitR?: THREE.WebGLRenderer;
  portraitCache = new Map<string, string>();

  init(container: HTMLElement) {
    this.container = container;
    const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.NoToneMapping;
    container.appendChild(r.domElement);
    this.renderer = r;

    this.scene.fog = new THREE.FogExp2('#3d2c5c', 0.028);
    this.scene.add(this.jeo);
    this.buildLights();
    this.buildSky();
    this.buildLand();
    this.buildArchitecture();
    this.buildCast();
    this.buildParticles();
    this.buildMaps();

    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.82);
    this.composer.addPass(this.bloom);
    this.paint = new ShaderPass(PaintShader);
    this.paint.uniforms.tGrain.value = paperGrainTexture();
    paperGrainTexture().wrapS = paperGrainTexture().wrapT = THREE.RepeatWrapping;
    this.composer.addPass(this.paint);
    this.composer.addPass(new OutputPass());

    // 그림자: 달빛 방향광이 플레이어 주변을 따라다닌다
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.moon.castShadow = true;
    this.moon.shadow.mapSize.set(2048, 2048);
    const sc = this.moon.shadow.camera;
    sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
    this.moon.shadow.bias = -0.0008;
    this.scene.add(this.moon.target);
    this.scene.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || c.name === '__outline') return;
      const mt = m.material as THREE.Material;
      if (mt.transparent || (mt as THREE.MeshBasicMaterial).isMeshBasicMaterial) return;
      m.castShadow = true;
      m.receiveShadow = true;
    });
    this.setQuality(readQuality());
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.shot = shotFor('title', this.aspect());
    this.camTo = this.shot;
    this.applyCam(this.shot);
    this.running = true;
    r.setAnimationLoop(() => this.frame());
  }

  quality: 'high' | 'low' = 'high';
  /** 그래픽 옵션: 고화질(그림자·블룸·고해상도) / 저사양 */
  setQuality(q: 'high' | 'low') {
    this.quality = q;
    try { localStorage.setItem('jeoseung.quality', q); } catch { /* noop */ }
    if (!this.renderer) return;
    this.renderer.shadowMap.enabled = q === 'high';
    this.renderer.setPixelRatio(q === 'high' ? Math.min(window.devicePixelRatio, 2) : 1);
    if (this.bloom) this.bloom.enabled = q === 'high';
    this.scene.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && m.material) (m.material as THREE.Material).needsUpdate = true; });
    if (this.container) this.resize();
  }

  aspect() {
    return this.container.clientWidth / Math.max(1, this.container.clientHeight);
  }

  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    const pr = this.renderer.getPixelRatio();
    this.paint.uniforms.uRes.value.set(w * pr, h * pr);
    this.bloom.resolution.set(w / 2, h / 2);
    this.shot = this.shotName === 'play' ? this.shotPlay() : shotFor(this.shotName, this.aspect());
    if (this.camT >= 1) { this.camTo = this.shot; this.applyCam(this.shot); }
    else this.camTo = this.shot;
  }

  // ───────────────────────── 조명 ─────────────────────────
  buildLights() {
    this.hemi = new THREE.HemisphereLight('#b9a6e8', '#3a2440', 0.95);
    this.scene.add(this.hemi);
    this.moon = new THREE.DirectionalLight('#d9d0ff', 1.0);
    this.moon.position.set(4, 8, 6);
    this.scene.add(this.moon);
    const rim = new THREE.DirectionalLight('#ffb38a', 0.9);
    rim.position.set(-3, 3, -6);
    this.scene.add(rim);
    const warm = (x: number, y: number, z: number, i = 4, d = 7) => {
      const l = new THREE.PointLight('#ffb070', i, d, 1.6);
      l.position.set(x, y, z);
      this.jeo.add(l);
      this.lanternLights.push(l);
      return l;
    };
    warm(0.9, 2.1, 1.2, 3.5, 5); // 창구 등불
    warm(-1.6, 2.4, -0.6, 2.5, 6);
    warm(0, 3.2, -7.6, 8, 10); // 관문
    warm(-5.6, 2.4, -2.0, 5, 6); // 집무석
    const fill = new THREE.PointLight('#ffe2c8', 1.6, 5, 1.4);
    fill.position.set(-5.6, 2.2, -3.2);
    this.jeo.add(fill);
  }

  buildSky() {
    const geo = new THREE.SphereGeometry(180, 48, 24);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        tA: { value: skyTexture('night') },
        tB: { value: skyTexture('night') },
        uMix: { value: 0 },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `uniform sampler2D tA; uniform sampler2D tB; uniform float uMix; varying vec2 vUv;
        void main(){ vec4 a = texture2D(tA, vUv); vec4 b = texture2D(tB, vUv); gl_FragColor = mix(a, b, uMix);
        #include <colorspace_fragment>
        }`,
    });
    // sRGB 텍스처를 그대로 출력하기 위해 선형 변환
    skyTexture('night').colorSpace = THREE.SRGBColorSpace;
    this.sky = new THREE.Mesh(geo, this.skyMat);
    this.sky.rotation.y = Math.PI;
    this.scene.add(this.sky);
  }

  setMood(m: Mood, instant = false) {
    if (m === this.mood) return;
    this.skyMat.uniforms.tA.value = this.skyMat.uniforms.uMix.value > 0.5 ? this.skyMat.uniforms.tB.value : this.skyMat.uniforms.tA.value;
    this.skyMat.uniforms.tB.value = skyTexture(m);
    this.skyMat.uniforms.uMix.value = 0;
    this.mood = m;
    this.moodK = instant ? 1 : 0;
    const fog = { night: '#3d2c5c', dawn: '#c9a3a8', hell: '#4a1a24', gray: '#3a3a4a' }[m];
    const hemiSky = { night: '#b9a6e8', dawn: '#ffe2c0', hell: '#ff8a6a', gray: '#9a9ab0' }[m];
    const tint = { night: [1, 1, 1], dawn: [1.08, 1.02, 0.95], hell: [1.1, 0.88, 0.85], gray: [0.9, 0.92, 1.0] }[m];
    this.moodTarget = { fog: new THREE.Color(fog), hemi: new THREE.Color(hemiSky), tint: new THREE.Color(...(tint as [number, number, number])) };
  }
  moodTarget = { fog: new THREE.Color('#3d2c5c'), hemi: new THREE.Color('#b9a6e8'), tint: new THREE.Color(1, 1, 1) };

  buildLand() {
    // 먼 산 3겹 (멀수록 옅게)
    const layers: [string, number, number, number][] = [
      ['#7d6c9e', 150, 40, 3],
      ['#5a4a7e', 110, 30, 7],
      ['#3e3160', 75, 20, 11],
    ];
    layers.forEach(([color, dist, h, seed], i) => {
      const t = mountainTexture(color, seed, 6 + i);
      const geo = new THREE.CylinderGeometry(dist, dist, h, 64, 1, true, Math.PI * 0.55, Math.PI * 0.9);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
      m.position.y = h / 2 - 3;
      m.rotation.y = Math.PI * 0.5;
      m.renderOrder = -10 + i;
      this.jeo.add(m);
    });
    // 마당
    const ground = mesh(new THREE.CircleGeometry(60, 48), toon('#ffffff', { map: stoneTexture() }), { rot: [-Math.PI / 2, 0, 0], noOutline: true });
    this.jeo.add(ground);
    // 안개 바다 (먼 곳)
    const seaT = mountainTexture('#cbb6dc', 21, 12);
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(55, 55, 10, 48, 1, true), new THREE.MeshBasicMaterial({ map: seaT, transparent: true, side: THREE.BackSide, opacity: 0.55, depthWrite: false }));
    sea.position.y = 1;
    this.jeo.add(sea);
  }

  buildArchitecture() {
    // 정전
    const main = buildHall({ bays: 5, bayW: 2.2, depth: 4.2, colH: 3.6, roofH: 2.4, plaque: '閻羅殿', base: 1.0 });
    main.position.set(0, 0, -24);
    this.jeo.add(main);
    for (const s of [-1, 1]) {
      const side = buildHall({ bays: 3, bayW: 2.0, depth: 3, colH: 2.8, roofH: 1.6 });
      side.position.set(s * 11, 0, -15);
      side.rotation.y = -s * Math.PI / 2;
      this.jeo.add(side);
    }
    // 관문
    const gate = buildGate();
    gate.position.set(0, 0, -9);
    this.jeo.add(gate);
    for (const s of [-1, 1]) {
      const l = buildLantern(1.4);
      l.position.set(s * 1.25, 3.0, -7.85);
      l.userData.swing = s;
      this.jeo.add(l);
      this.ambientLanterns.push(l);
    }
    // 석등 길
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const sl = buildStoneLantern();
      sl.position.set(s * 2.6, 0, -2.5 - i * 4.2);
      this.jeo.add(sl);
    }
    // 줄에 매단 초롱
    for (let i = 0; i < 7; i++) {
      const l = buildLantern(0.7, i % 2 ? '#e0582e' : '#d8432e');
      l.position.set(-3 + i, 4.3 - Math.sin((i / 6) * Math.PI) * 0.6, -6);
      l.userData.swing = i;
      this.jeo.add(l);
      this.ambientLanterns.push(l);
    }
    // 창구
    const booth = buildBooth();
    this.jeo.add(booth.group);
    this.boothStamp = booth.stamp;
    this.boothUpper = booth.upper;
    const bl = buildLantern(0.85);
    bl.position.set(1.05, 2.05, 0.7);
    bl.userData.swing = 3;
    this.jeo.add(bl);
    this.boothLantern = bl;
    this.ambientLanterns.push(bl);
    // 매화
    const t1 = buildBlossomTree(3);
    t1.position.set(5.5, 0, -6);
    this.jeo.add(t1);
    const t2 = buildBlossomTree(8);
    t2.position.set(-5.2, 0, -10);
    t2.scale.setScalar(0.9);
    this.jeo.add(t2);
    // 염라 집무석
    const throne = buildThrone(irworobongdoTexture());
    throne.position.copy(THRONE_POS);
    throne.rotation.y = Math.PI / 2;
    this.jeo.add(throne);
    const tl = buildLantern(0.9);
    tl.position.set(THRONE_POS.x + 1.2, 2.5, THRONE_POS.z + 1.3);
    this.jeo.add(tl);
    this.ambientLanterns.push(tl);
  }
  ambientLanterns: THREE.Group[] = [];
  boothUpper!: THREE.Group;
  boothLantern!: THREE.Group;

  buildCast() {
    this.yeomra = buildYeomra(YEOMRA_LOOK as unknown as CharacterLook);
    this.yeomra.root.position.set(THRONE_POS.x - 0.2, 0.4, THRONE_POS.z);
    this.yeomra.root.rotation.y = Math.PI / 2;
    this.jeo.add(this.yeomra.root);
    this.ambient.push(this.yeomra);

    this.staff = buildDokkaebi();
    this.staff.root.position.set(THRONE_POS.x + 1.0, 0.4, THRONE_POS.z - 1.15);
    this.staff.root.rotation.y = Math.PI / 2 - 0.5;
    this.jeo.add(this.staff.root);
    this.ambient.push(this.staff);

    // 유령들
    const paths: ((t: number) => THREE.Vector3)[] = [
      (t) => V(-1.6 + Math.sin(t * 0.4) * 0.6, 2.3 + Math.sin(t * 1.3) * 0.15, -6.5 + Math.cos(t * 0.4) * 0.5),
      (t) => V(1.9 + Math.sin(t * 0.3 + 2) * 0.5, 1.6 + Math.sin(t * 1.1) * 0.15, -5.2),
      (t) => V(-2.4 + Math.sin(t * 0.25) * 1.2, 2.6 + Math.sin(t * 0.9) * 0.2, -1.8),
      (t) => V(3.4 + Math.cos(t * 0.2) * 1.5, 2.6 + Math.sin(t * 1.4) * 0.2, -11 + Math.sin(t * 0.2) * 1.5),
      (t) => V(-6.6 + Math.sin(t * 0.3) * 0.6, 1.5 + Math.sin(t * 1.2) * 0.2, 0.8),
    ];
    paths.forEach((p, i) => {
      const g = buildGhost(i, i === 1 ? 1.4 : 1.0 + (i % 3) * 0.15);
      this.jeo.add(g.root);
      this.ghosts.push({ ch: g, path: p });
    });
    // 타이틀용 도장 든 유령
    const stampGhost = buildGhost(9, 1.6);
    const st = new THREE.Group();
    st.add(mesh(new THREE.BoxGeometry(0.14, 0.07, 0.14), toon('#b3261e')));
    st.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 10), toon('#6a3a22'), { pos: [0, 0.11, 0] }));
    st.position.set(0.2, -0.05, 0.12);
    st.rotation.z = -0.5;
    stampGhost.root.add(st);
    this.jeo.add(stampGhost.root);
    this.ghosts.push({ ch: stampGhost, path: (t) => V(0.75, 1.55 + Math.sin(t * 1.6) * 0.08, -4.6) });
  }

  buildParticles() {
    const N = 260;
    const pos = new Float32Array(N * 3);
    const r = rng(4);
    for (let i = 0; i < N; i++) pos.set([(r() - 0.5) * 22, 0.3 + r() * 5, -r() * 26 + 2], i * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.userData.base = pos.slice();
    this.fireflies = new THREE.Points(geo, new THREE.PointsMaterial({ map: softSprite('dot'), color: '#ffd28a', size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.jeo.add(this.fireflies);
    const mt = softSprite('mist');
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, color: '#cdb8e8', transparent: true, opacity: 0.28, depthWrite: false }));
      s.position.set((r() - 0.5) * 24, 0.4 + r() * 0.8, -r() * 24 - 1);
      s.scale.set(5 + r() * 4, 1.6 + r(), 1);
      s.userData.v = 0.1 + r() * 0.2;
      this.jeo.add(s);
      this.mist.push(s);
    }
  }

  // ───────────────────────── 카메라 ─────────────────────────
  playFocus: { cy: number; h: number } | null = null;
  /** 심판 화면: DOM 의 '망자 창' 위치에 맞춰 카메라 중심/화각 조정 */
  setPlayFocus(cy: number | null, h: number) {
    this.playFocus = cy === null ? null : { cy, h };
    if (this.shotName === 'play') {
      const s = this.shotPlay();
      if (this.camT >= 1) this.camTo = s;
      else this.camTo = s;
    }
  }
  shotPlay(): Shot {
    const s = shotFor('play', this.aspect());
    if (this.playFocus) {
      const dist = s.pos.distanceTo(s.target);
      const extent = 0.9 / Math.max(0.12, this.playFocus.h);
      s.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(2 * Math.atan(extent / 2 / dist)), 34, 72);
      s.centerY = THREE.MathUtils.clamp(this.playFocus.cy, 0.15, 0.6);
    }
    return s;
  }

  setShot(name: ShotName, instant = false) {
    this.shotName = name;
    this.setExploreActive(name === 'explore');
    this.applyMapVisibility(name === 'play' || name === 'decorate' ? 'court' : name === 'explore' ? this.mapId : 'jeoseung');
    if (name === 'explore') this.setMap(this.mapId);
    const s = name === 'play' ? this.shotPlay() : shotFor(name, this.aspect());
    if (instant) {
      this.applyCam(s);
      this.camT = 1;
      this.camTo = s;
      return;
    }
    this.camFrom = { pos: this.camera.position.clone(), target: this.currentTarget.clone(), fov: this.currentFov, centerY: this.currentCY };
    this.camTo = s;
    this.camT = 0;
  }
  currentTarget = V(0, 0, 0);
  currentFov = 45;
  currentCY = 0.5;

  applyCam(s: { pos: THREE.Vector3; target: THREE.Vector3; fov: number; centerY: number }) {
    this.camera.position.copy(s.pos);
    this.currentTarget.copy(s.target);
    this.currentFov = s.fov;
    this.currentCY = s.centerY;
    const w = this.container.clientWidth, h = this.container.clientHeight;
    const cy = s.centerY;
    const Hf = cy < 0.5 ? 2 * (1 - cy) * h : 2 * cy * h;
    const y0 = cy < 0.5 ? Hf / 2 - cy * h : 0;
    this.camera.aspect = w / Hf;
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(s.fov / 2)) * (Hf / h)));
    this.camera.setViewOffset(w, Hf, 0, y0, w, h);
    this.camera.lookAt(s.target);
    this.camera.updateProjectionMatrix();
  }

  // ───────────────────────── 망자 ─────────────────────────
  presentSoul(look: CharacterLook, seed: number) {
    this.effects.forEach((e) => e.kill?.());
    this.effects = [];
    if (this.soul) {
      this.scene.remove(this.soul.root);
      this.soul.dispose();
    }
    const ch = buildHuman(look, seed);
    ch.root.position.set(2.4, BOOTH_STEP, 0).add(COURT);
    this.scene.add(ch.root);
    this.soul = ch;
    this.soulState = { mode: 'enter', t: 0 };
    ch.setExpression(look.age === 'old' && look.eyes === 'gentle' ? 'smile' : 'neutral');
  }

  clearSoul() {
    if (this.soul) {
      this.scene.remove(this.soul.root);
      this.soul.dispose();
      this.soul = null;
    }
  }

  soulExpression(e: Expression) { this.soul?.setExpression(e); }
  soulSuspicion(s: number) { this.soul?.setSuspicion(s); }
  soulTalk(ms?: number) { this.soul?.talk(ms); }
  yeomraTalk(ms?: number) { this.yeomra?.talk(ms); this.staff?.talk(ms); }
  queueTalk(id: string, ms?: number) { this.queue.find((q) => q.id === id)?.ch.talk(ms); }
  yeomraExpression(e: Expression) { this.yeomra?.setExpression(e); }

  dismissSoul(v: Verdict | 'timeout') {
    if (!this.soul) return;
    this.soulState = { mode: 'exit', t: 0, verdict: v };
    const color = v === '천국' ? '#ffd76a' : v === '환생' ? '#5fe0c8' : v === '지옥' ? '#ff5a3a' : '#9a8ab8';
    if (v === 'timeout') { this.soul.setExpression('angry'); return; }
    this.soul.setExpression(v === '지옥' ? 'panic' : 'happy');
    this.spawnVerdictFx(v, color);
  }

  spawnVerdictFx(v: Verdict, color: string) {
    const base = this.soul ? this.soul.root.position.clone() : V(0, 0, 0);
    if (v === '천국') {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 8, 24, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      m.position.copy(base).add(V(0, 4, 0));
      this.scene.add(m);
      let t = 0;
      this.effects.push({ kill: () => this.scene.remove(m), update: (_, dt) => { t += dt; (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(Math.min(1, t / 2.2) * Math.PI) * 0.3; if (t > 2.2) { this.scene.remove(m); return false; } return true; } });
    }
    // 입자 소용돌이
    const N = 90;
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softSprite('dot'), color, size: 0.09, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.scene.add(pts);
    const seeds = Array.from({ length: N }, () => [Math.random() * Math.PI * 2, Math.random(), Math.random()]);
    let t = 0;
    const light = new THREE.PointLight(color, 0, 4, 1.5);
    light.position.copy(base).add(V(0, v === '지옥' ? 0.3 : 1.4, 0.5));
    this.scene.add(light);
    this.effects.push({
      kill: () => { this.scene.remove(pts); this.scene.remove(light); geo.dispose(); },
      update: (_, dt) => {
        t += dt;
        const k = t / 2.0;
        light.intensity = Math.sin(Math.min(1, k) * Math.PI) * 6;
        seeds.forEach(([a, r, h], i) => {
          const ang = a + t * (v === '환생' ? 4 : 1.5);
          const rad = 0.35 + r * 0.3 + (v === '환생' ? Math.sin(k * Math.PI) * 0.2 : 0);
          const y = v === '천국' ? h * 2 + k * 2.5 : v === '지옥' ? 1.6 * h - k * 1.6 : 0.2 + h * 1.8;
          pos.set([base.x + Math.cos(ang) * rad, y, base.z + Math.sin(ang) * rad], i * 3);
        });
        geo.attributes.position.needsUpdate = true;
        (pts.material as THREE.PointsMaterial).opacity = 1 - Math.max(0, k - 0.6) / 0.4;
        if (t > 2.0) { this.scene.remove(pts); this.scene.remove(light); geo.dispose(); return false; }
        return true;
      },
    });
  }

  /** 도장 쾅 — 카메라 흔들림 + 색 섬광 + 책상 위 도장이 내려찍힘 */
  stampSlam(v: Verdict) {
    this.shake = 0.5;
    this.stampAnim = 0;
    this.stampColor.set(v === '천국' ? '#ffe08a' : v === '환생' ? '#8af0dc' : '#ff7a5a');
  }

  // ───────────────────────── 탐색 모드 ─────────────────────────
  player: Character | null = null;
  playerHeading = Math.PI;
  moveInput = { x: 0, y: 0 };
  walkPhase = 0;
  queue: { id: string; ch: Character }[] = [];
  orbObjs = new Map<string, THREE.Group>();
  coinObjs = new Map<string, THREE.Object3D>();
  interactables: Interactable[] = [];
  nearestId: string | null = null;
  onNearest?: (it: Interactable | null) => void;
  onCoin?: (id: string) => void;
  followTarget = V(0, 0, 0);

  // ───── 플레이어: 이승의 사람 ↔ 저승의 귀신 (같은 주인공, 두 가지 모습) ─────
  playerRoot = new THREE.Group();
  human: Character | null = null;
  ghostForm: Character | null = null;
  ghostK = 1; // 0 사람, 1 귀신
  vy = 0;
  jumpY = 0;
  runHeld = false;
  inputLocked = false;
  camYaw = 0;
  camPitch = 0.42;
  camDist = 5.6;
  camDistCur = 5.6;
  camLift = 0;
  lastDrag = -10;
  camRay = new THREE.Raycaster();

  ensurePlayer(look: CharacterLook) {
    if (this.player) return;
    this.human = buildHuman(SELF_HUMAN_LOOK, 3);
    this.ghostForm = buildHuman({ ...look, pose: 'walk' }, 3);
    this.ghostForm.setGhost?.(1);
    this.playerRoot.add(this.human.root, this.ghostForm.root);
    this.playerRoot.visible = false;
    this.scene.add(this.playerRoot);
    this.playerRoot.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && c.name !== '__outline') m.castShadow = true; });
    const self = this;
    this.player = {
      root: this.playerRoot,
      look,
      kind: 'human',
      setExpression(e) { self.human?.setExpression(e); self.ghostForm?.setExpression(e); },
      setSuspicion() {},
      talk(ms) { self.human?.talk(ms); self.ghostForm?.talk(ms); },
      update(t, dt) { if (self.human?.root.visible) self.human.update(t, dt); if (self.ghostForm?.root.visible) self.ghostForm.update(t, dt); },
      headWorld() { return self.playerRoot.position.clone().add(V(0, 1.3, 0)); },
      dispose() {},
    };
    this.setForm(1);
    this.followTarget.copy(this.playerRoot.position);
  }

  // ───── 마법 관문 변신 연출 ─────
  transition: { t: 0 | number; fromK: number; toK: number; to: MapKey; spawn: [number, number, number]; gate: THREE.Object3D | null; switched: boolean; done: () => void; fx: THREE.Group; gatePos: THREE.Vector3; startPos: THREE.Vector3 } | null = null;

  /** 이승 ↔ 저승 관문: 문이 열리고 문양·입자·꽃잎·구름이 감싸며 사람 ↔ 귀신으로 변신 */
  portalSequence(portalId: string, done: () => void) {
    const pt = PORTALS.find((p) => p.id === portalId);
    if (!pt || this.transition) return;
    this.inputLocked = true;
    this.moveInput = { x: 0, y: 0 };
    const gate = this.mapGroups[this.mapId].getObjectByName('magicGate') ?? null;
    const fx = new THREE.Group();
    const toGhost = pt.to !== 'iseung';
    // 회전하는 금빛·푸른빛 입자
    const N = 160;
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const gold = new THREE.Points(geo, new THREE.PointsMaterial({ map: softSprite('dot'), color: '#ffd76a', size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const geo2 = geo.clone();
    const blue = new THREE.Points(geo2, new THREE.PointsMaterial({ map: softSprite('dot'), color: '#8ac8ff', size: 0.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    fx.add(gold, blue);
    // 꽃잎
    const petalGeo = new THREE.SphereGeometry(0.06, 6, 4);
    petalGeo.scale(1.4, 0.25, 0.8);
    for (let i = 0; i < 26; i++) {
      const pm = new THREE.Mesh(petalGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? '#f8b8cc' : '#ffe0ea', transparent: true, opacity: 0.95 }));
      pm.userData.seed = Math.random() * 10;
      pm.name = 'petal';
      fx.add(pm);
    }
    // 구름
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('mist'), color: '#f4f0ff', transparent: true, opacity: 0, depthWrite: false }));
      c.scale.set(1.6, 0.9, 1);
      c.userData.seed = i;
      c.name = 'cloud';
      fx.add(c);
    }
    const light = new THREE.PointLight(toGhost ? '#9ab8ff' : '#ffe0a0', 0, 6, 1.3);
    light.position.y = 1.2;
    fx.add(light);
    this.playerRoot.add(fx);
    const o0 = ORIGIN[this.mapId];
    const gatePos = gate ? gate.getWorldPosition(new THREE.Vector3()) : V(pt.x + o0.x, 0, pt.z + o0.z);
    this.transition = { t: 0, fromK: this.ghostK, toK: toGhost ? 1 : 0, to: pt.to, spawn: pt.spawn, gate, switched: false, done, fx, gatePos, startPos: this.playerRoot.position.clone() };
    // 관문 쪽으로 몸을 돌림
    const o = ORIGIN[this.mapId];
    this.playerHeading = Math.atan2(pt.x + o.x - this.playerRoot.position.x, pt.z + o.z - this.playerRoot.position.z);
  }

  updateTransition(dt: number) {
    const tr = this.transition;
    if (!tr) return;
    tr.t += dt;
    const T1 = 2.1, T2 = 3.0;
    const t = tr.t;
    // 문 열림 (관문 문짝이 바깥으로 회전) + 문양 빛
    if (tr.gate && !tr.switched) {
      const k = Math.min(1, t / 0.9);
      const dl = tr.gate.getObjectByName('doorL'), dr = tr.gate.getObjectByName('doorR');
      if (dl) dl.rotation.y = -k * 1.3;
      if (dr) dr.rotation.y = k * 1.3;
      const sw = tr.gate.getObjectByName('swirl') as THREE.Mesh | undefined;
      if (sw) { sw.rotation.z += dt * (1 + k * 4); (sw.material as THREE.MeshBasicMaterial).opacity = 0.4 + 0.6 * k; }
    }
    // 입자 소용돌이
    const ga = (tr.fx.children[0] as THREE.Points).geometry.attributes.position as THREE.BufferAttribute;
    const ba = (tr.fx.children[1] as THREE.Points).geometry.attributes.position as THREE.BufferAttribute;
    const intensity = t < T1 ? Math.min(1, t / 0.6) : Math.max(0, 1 - (t - T1) / (T2 - T1));
    for (let i = 0; i < ga.count; i++) {
      const a = i * 0.39 + t * (2.2 + (i % 5) * 0.3);
      const r = 0.55 + (i % 7) * 0.06 + Math.sin(t * 2 + i) * 0.08;
      const h = ((i * 0.013 + t * 0.6) % 1) * 2.2;
      ga.setXYZ(i, Math.cos(a) * r, h, Math.sin(a) * r);
      ba.setXYZ(i, Math.cos(-a * 1.2) * (r + 0.15), 2.2 - h, Math.sin(-a * 1.2) * (r + 0.15));
    }
    ga.needsUpdate = true; ba.needsUpdate = true;
    ((tr.fx.children[0] as THREE.Points).material as THREE.PointsMaterial).opacity = intensity;
    ((tr.fx.children[1] as THREE.Points).material as THREE.PointsMaterial).opacity = intensity;
    tr.fx.children.forEach((c) => {
      if (c.name === 'petal') {
        const sd = c.userData.seed as number;
        const a = sd + t * 1.6;
        c.position.set(Math.cos(a) * (0.9 + Math.sin(sd) * 0.2), 0.3 + ((sd * 0.3 + t * 0.5) % 1) * 2, Math.sin(a) * (0.9 + Math.sin(sd) * 0.2));
        c.rotation.set(t * 3 + sd, t * 2, 0);
        ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = intensity;
      } else if (c.name === 'cloud') {
        const sd = c.userData.seed as number;
        const a = sd * 1.05 + t * 0.8;
        c.position.set(Math.cos(a) * 1.0, 0.4 + (sd % 3) * 0.5, Math.sin(a) * 1.0);
        ((c as THREE.Sprite).material as THREE.SpriteMaterial).opacity = 0.75 * intensity;
      } else if ((c as THREE.PointLight).isPointLight) (c as THREE.PointLight).intensity = 6 * intensity;
    });
    // 변신 (사람 ↔ 귀신)
    const mk = THREE.MathUtils.smoothstep(t, 0.5, T1 - 0.2);
    this.setForm(tr.fromK + (tr.toK - tr.fromK) * mk);
    // 문 안으로 걸어 들어간다 (문이 열린 뒤)
    if (!tr.switched) {
      const wk = THREE.MathUtils.smoothstep(t, 0.7, T1 - 0.1);
      const dest = tr.gatePos.clone().lerp(tr.startPos, 0.08);
      this.playerRoot.position.x = THREE.MathUtils.lerp(tr.startPos.x, dest.x, wk);
      this.playerRoot.position.z = THREE.MathUtils.lerp(tr.startPos.z, dest.z, wk);
      this.walkPhase += dt * 9 * (wk > 0 && wk < 1 ? 1 : 0);
      const form = this.ghostK > 0.5 ? this.ghostForm : this.human;
      form?.setMotion?.(wk > 0 && wk < 1 ? 'walk' : 'idle', this.walkPhase, 0.8);
    }
    this.playerRoot.position.y = Math.sin(Math.min(1, t / T1) * Math.PI) * 0.25;
    this.camDist += (4.8 - this.camDist) * Math.min(1, dt * 1.5);
    // 섬광 후 맵 전환
    this.paint.uniforms.uFlash.value = t > T1 - 0.35 && t < T1 + 0.5 ? Math.max(0, 1 - Math.abs(t - T1) / 0.4) * 0.85 : this.paint.uniforms.uFlash.value;
    (this.paint.uniforms.uFlashColor.value as THREE.Color).set(tr.toK > 0.5 ? '#c8d8ff' : '#fff0d0');
    if (!tr.switched && t >= T1) {
      tr.switched = true;
      const dl = tr.gate?.getObjectByName('doorL'), dr = tr.gate?.getObjectByName('doorR');
      if (dl) dl.rotation.y = 0; if (dr) dr.rotation.y = 0;
      this.mapId = tr.to;
      this.applyMapVisibility(tr.to);
      this.setMap(tr.to, tr.spawn);
      this.setForm(tr.toK);
      tr.done();
    }
    if (t >= T2) {
      this.playerRoot.remove(tr.fx);
      this.paint.uniforms.uFlash.value = 0;
      this.transition = null;
      this.inputLocked = false;
      this.setForm(tr.toK);
      this.camDist = 5.6;
    }
  }

  /** 0 = 사람, 1 = 귀신. 중간값은 변신 중 */
  setForm(k: number) {
    this.ghostK = k;
    if (!this.human || !this.ghostForm) return;
    this.human.root.visible = k < 0.98;
    this.ghostForm.root.visible = k > 0.02;
    this.human.setGhost?.(Math.min(1, k * 1.15));
    const gs = Math.max(0.001, k);
    this.ghostForm.root.scale.setScalar(0.7 * (0.6 + 0.4 * gs));
    const gm = this.ghostForm.root;
    gm.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && (m.material as THREE.MeshToonMaterial).isMeshToonMaterial && m.userData.ownMat) (m.material as THREE.MeshToonMaterial).opacity = 0.5 * k + 0.02; });
  }

  setExploreActive(on: boolean) {
    this.playerRoot.visible = on;
    if (this.boothUpper) { this.boothUpper.visible = !on; this.boothLantern.visible = !on; }
    this.queue.forEach((q) => (q.ch.root.visible = on && this.mapId === 'jeoseung'));
    if (!on) { this.moveInput = { x: 0, y: 0 }; this.setNearest(null); if (this.promptTag) this.promptTag.visible = false; }
  }

  placePlayer(x: number, z: number, heading = Math.PI) {
    if (!this.player) return;
    this.playerRoot.position.set(x, 0, z);
    this.playerHeading = heading;
    this.playerRoot.rotation.y = heading;
    this.camYaw = heading + Math.PI;
    this.camYawOffset = 0;
    this.followTarget.copy(this.playerRoot.position);
    this.camDistCur = this.camDist;
  }

  setMoveInput(x: number, y: number) {
    const l = Math.hypot(x, y);
    this.moveInput = l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  setRun(on: boolean) { this.runHeld = on; }
  jump() {
    if (this.inputLocked || this.jumpY > 0.01 || this.shotName !== 'explore') return;
    this.vy = this.ghostK > 0.5 ? 4.6 : 5.4;
  }
  /** 카메라 회전 (드래그) · 줌 (휠/핀치) */
  camYawOffset = 0;
  orbit(dx: number, dy: number) {
    this.camYawOffset = THREE.MathUtils.clamp(this.camYawOffset - dx * 0.0065, -1.2, 1.2); // 뒷모습이 보이는 범위까지만
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, 0.18, 0.85);
    this.lastDrag = this.clock.elapsedTime;
  }
  zoom(f: number) { this.camDist = THREE.MathUtils.clamp(this.camDist * f, 4.6, 7.5); } // 너무 가까이 붙지 않게

  /** 오늘 줄 선 망자들 (앞에서부터) */
  setQueue(list: { id: string; look: CharacterLook; seed: number }[]) {
    const keep = new Set(list.map((l) => l.id));
    this.queue = this.queue.filter((q) => {
      if (keep.has(q.id)) return true;
      this.scene.remove(q.ch.root);
      q.ch.dispose();
      return false;
    });
    list.forEach((l) => {
      if (!this.queue.find((q) => q.id === l.id)) {
        const ch = buildHuman(l.look, l.seed);
        ch.setExpression(l.look.age === 'old' && l.look.eyes === 'gentle' ? 'smile' : 'neutral');
        this.scene.add(ch.root);
        this.queue.push({ id: l.id, ch });
      }
    });
    this.queue.sort((a, b) => list.findIndex((l) => l.id === a.id) - list.findIndex((l) => l.id === b.id));
    this.queue.forEach((q, i) => {
      q.ch.root.position.set(i % 2 ? 0.35 : -0.35, 0, -1.6 - i * 1.25);
      q.ch.root.rotation.y = 0;
      q.ch.root.visible = this.shotName === 'explore';
    });
  }

  setOrbs(list: OrbSpec[]) {
    const keep = new Set(list.map((o) => o.id));
    for (const [id, g] of this.orbObjs) if (!keep.has(id)) { this.burst(g.position, '#ffe7a8'); this.scene.remove(g); this.orbObjs.delete(id); }
    list.forEach((o) => {
      if (this.orbObjs.has(o.id)) return;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.92 })));
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' })));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('dot'), color: o.color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.setScalar(1.1);
      g.add(halo);
      g.position.set(o.x, 0.75, o.z);
      g.userData.baseY = 0.75;
      this.scene.add(g);
      this.orbObjs.set(o.id, g);
    });
  }

  setCoins(list: CoinSpec[]) {
    const keep = new Set(list.map((c) => c.id));
    for (const [id, m] of this.coinObjs) if (!keep.has(id)) { this.scene.remove(m); this.coinObjs.delete(id); }
    list.forEach((c) => {
      if (this.coinObjs.has(c.id)) return;
      const g = new THREE.Group();
      g.add(mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 24), toon('#e8c45a', { emissive: '#8a6a10', emissiveIntensity: 0.9 }), { rot: [Math.PI / 2, 0, 0] }));
      g.add(mesh(new THREE.BoxGeometry(0.07, 0.07, 0.04), toon('#5a3a10'), { noOutline: true }));
      g.position.set(c.x, 0.45, c.z);
      this.scene.add(g);
      this.coinObjs.set(c.id, g);
    });
  }

  burst(at: THREE.Vector3, color: string) {
    const N = 40;
    const pos = new Float32Array(N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softSprite('dot'), color, size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.scene.add(pts);
    const dirs = Array.from({ length: N }, () => V(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize());
    let t = 0;
    const c = at.clone();
    this.effects.push({
      kill: () => this.scene.remove(pts),
      update: (_, dt) => {
        t += dt;
        dirs.forEach((d, i) => pos.set([c.x + d.x * t * 1.6, c.y + d.y * t * 1.6 - t * t, c.z + d.z * t * 1.6], i * 3));
        geo.attributes.position.needsUpdate = true;
        (pts.material as THREE.PointsMaterial).opacity = 1 - t / 1.0;
        if (t > 1) { this.scene.remove(pts); geo.dispose(); return false; }
        return true;
      },
    });
  }

  promptTag: THREE.Sprite | null = null;
  promptKey = '';
  /** 3D 공간 속 상호작용 안내 — 대상 머리 위에 떠 있는 한지 이름표 */
  updatePrompt(it: Interactable | null, t: number) {
    if (!this.promptTag) {
      this.promptTag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
      this.promptTag.renderOrder = 999;
      this.scene.add(this.promptTag);
    }
    const tag = this.promptTag;
    tag.visible = !!it && !this.inputLocked && !this.cine && this.shotName === 'explore';
    if (!it) return;
    const key = it.kind + it.label;
    if (key !== this.promptKey) {
      this.promptKey = key;
      const [c, ctx] = canvas(512, 160);
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
      const grd = ctx.createLinearGradient(0, 20, 0, 130);
      grd.addColorStop(0, '#fbf3df'); grd.addColorStop(1, '#e6d5b2');
      ctx.fillStyle = grd;
      ctx.beginPath(); ctx.roundRect(20, 22, 472, 100, 18); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#7a3a24'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#8e2f26'; ctx.beginPath(); ctx.roundRect(36, 38, 68, 68, 12); ctx.fill();
      ctx.fillStyle = '#fff3d8'; ctx.font = '900 44px "Noto Sans KR", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('E', 70, 74);
      ctx.fillStyle = '#2a2030'; ctx.font = '800 40px "Noto Sans KR", sans-serif'; ctx.textAlign = 'left';
      const label = it.label.length > 13 ? it.label.slice(0, 13) + '…' : it.label;
      ctx.fillText(label, 122, 74);
      ctx.fillStyle = '#7a3a24'; ctx.beginPath(); ctx.moveTo(240, 122); ctx.lineTo(272, 122); ctx.lineTo(256, 146); ctx.fill();
      const old = (tag.material as THREE.SpriteMaterial).map;
      (tag.material as THREE.SpriteMaterial).map = tex(c);
      (tag.material as THREE.SpriteMaterial).needsUpdate = true;
      old?.dispose();
    }
    const h = it.kind === 'soul' || it.kind === 'living' || it.kind === 'afterSoul' ? 2.05 : it.kind === 'portal' ? 2.9 : it.kind === 'booth' || it.kind === 'room' ? 2.0 : 1.6;
    tag.position.set(it.x, h + Math.sin(t * 2.4) * 0.05, it.z);
    const sc = this.aspect() < 0.8 ? 0.24 : 0.16;
    tag.scale.set(sc, sc * 0.3125, 1);
  }

  setNearest(it: Interactable | null) {
    const id = it ? it.id : null;
    if (id === this.nearestId) return;
    this.nearestId = id;
    this.onNearest?.(it);
  }

  collide(pw: THREE.Vector3) {
    const R = 0.3;
    const o = ORIGIN[this.mapId];
    const def = MAP_DEF[this.mapId];
    const p = pw.clone().sub(o);
    p.x = THREE.MathUtils.clamp(p.x, def.bounds.x0, def.bounds.x1);
    p.z = THREE.MathUtils.clamp(p.z, def.bounds.z0, def.bounds.z1);
    const extraCircles: [number, number, number][] = this.mapId === 'jeoseung'
      ? this.queue.map((q) => [q.ch.root.position.x, q.ch.root.position.z, 0.28])
      : this.mapId === 'iseung' ? this.livingChars.map((c) => [c.root.position.x - o.x, c.root.position.z - o.z, 0.3])
      : this.mapId === 'court' ? this.decorList.map((d) => [d.x, d.z, d.r * 0.8])
      : this.afterChars.filter((a) => a.place === this.mapId).map((a) => [a.ch.root.position.x, a.ch.root.position.z, 0.28]);
    for (const [x0, z0, x1, z1] of def.rects) {
      if (p.x > x0 - R && p.x < x1 + R && p.z > z0 - R && p.z < z1 + R) {
        const dl = p.x - (x0 - R), dr = x1 + R - p.x, dt = p.z - (z0 - R), db = z1 + R - p.z;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) p.x = x0 - R; else if (m === dr) p.x = x1 + R; else if (m === dt) p.z = z0 - R; else p.z = z1 + R;
      }
    }
    for (const [cx, cz, r] of [...def.circles, ...extraCircles]) {
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), m = r + R;
      if (d < m && d > 1e-4) { p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m; }
    }
    pw.copy(p.add(o));
  }

  updateExplore(t: number, dt: number) {
    const pl = this.player;
    if (!pl) return;
    const root = pl.root;
    if (this.auto) {
      const a = this.auto;
      const dx = a.x - root.position.x, dz = a.z - root.position.z, d = Math.hypot(dx, dz);
      if (d < 0.12) {
        this.playerHeading += Math.atan2(Math.sin(a.heading - this.playerHeading), Math.cos(a.heading - this.playerHeading)) * Math.min(1, dt * 6);
        if (Math.abs(Math.atan2(Math.sin(a.heading - this.playerHeading), Math.cos(a.heading - this.playerHeading))) < 0.05) {
          this.camYaw = a.heading + Math.PI;
          this.auto = null;
          this.inputLocked = false;
          a.done();
        }
      } else {
        const sp = Math.min(d, 2.3 * dt);
        root.position.x += (dx / d) * sp; root.position.z += (dz / d) * sp;
        const want = Math.atan2(dx, dz);
        this.playerHeading += Math.atan2(Math.sin(want - this.playerHeading), Math.cos(want - this.playerHeading)) * Math.min(1, dt * 8);
        this.walkPhase += dt * 10;
        // 카메라는 캐릭터 뒤에서 따라감
        let dy = this.playerHeading + Math.PI - this.camYaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        this.camYaw += dy * Math.min(1, dt * 2.5);
      }
      root.rotation.y = this.playerHeading;
      const ghostA = this.ghostK > 0.5;
      root.position.y = ghostA ? 0.14 + Math.sin(t * 2.2) * 0.05 : 0;
      (ghostA ? this.ghostForm : this.human)?.setMotion?.(d < 0.12 ? (ghostA ? 'float' : 'idle') : ghostA ? 'float' : 'walk', this.walkPhase, 1);
      pl.update(t, dt);
      this.updatePrompt(null, t);
      return;
    }
    const { x, y } = this.inputLocked ? { x: 0, y: 0 } : this.moveInput;
    const mag = Math.hypot(x, y);
    const moving = mag > 0.08;
    const run = moving && (this.runHeld || mag > 0.92);
    // 캐릭터 기준 이동: 위/아래 = 앞뒤, 좌/우 = 방향 돌리기 (카메라는 항상 등 뒤)
    if (moving) {
      const turn = (run ? 1.9 : 2.4) * x * dt;
      this.playerHeading -= turn;
      const fwd = y >= 0 ? y : y * 0.6;
      if (Math.abs(fwd) > 0.05) {
        const speed = (run && y > 0 ? 4.8 : 2.5) * Math.min(1, Math.abs(fwd) * 1.2) * Math.sign(fwd);
        const next = root.position.clone().add(V(Math.sin(this.playerHeading) * speed * dt, 0, Math.cos(this.playerHeading) * speed * dt));
        this.collide(next);
        root.position.x = next.x; root.position.z = next.z;
        this.walkPhase += dt * (run ? 15 : 10);
      } else this.walkPhase += dt * 6; // 제자리에서 돌 때 발걸음
    } else this.walkPhase += dt * 2;
    // 점프 · 중력
    this.vy -= 14 * dt;
    this.jumpY = Math.max(0, this.jumpY + this.vy * dt);
    if (this.jumpY === 0) this.vy = Math.max(0, this.vy);
    const airborne = this.jumpY > 0.02;
    const ghost = this.ghostK > 0.5;
    const hover = ghost ? 0.14 + Math.sin(t * 2.2) * 0.05 : 0;
    if (!this.transition) root.position.y = this.jumpY + hover + (!ghost && moving && !airborne ? Math.abs(Math.sin(this.walkPhase)) * (run ? 0.06 : 0.03) : 0);
    root.rotation.y = this.playerHeading;
    // 카메라: 항상 캐릭터 등 뒤. 드래그로 둘러본 시점은 손을 떼면 천천히 제자리로
    if (t - this.lastDrag > 0.7) this.camYawOffset *= Math.max(0, 1 - dt * 2.5);
    {
      const want = this.playerHeading + Math.PI + this.camYawOffset;
      let dyaw = want - this.camYaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      this.camYaw += dyaw * Math.min(1, dt * 7);
    }
    root.rotation.z = moving && !airborne ? Math.sin(this.walkPhase) * (run ? 0.04 : 0.025) : 0;
    const form = ghost ? this.ghostForm : this.human;
    const motion = airborne ? 'jump' : ghost ? (moving ? (run ? 'run' : 'float') : 'float') : moving ? (run ? 'run' : 'walk') : 'idle';
    if (!this.transition) form?.setMotion?.(motion, this.walkPhase, ghost && moving ? 0.6 : 1);
    pl.update(t, dt);

    this.livingChars.forEach((c) => {
      const dx = root.position.x - c.root.position.x, dz = root.position.z - c.root.position.z;
      const want = Math.hypot(dx, dz) < 2.4 ? Math.atan2(dx, dz) : (c.root.userData.face as number);
      c.root.rotation.y += (want - c.root.rotation.y) * Math.min(1, dt * 5);
      c.update(t, dt);
    });
    if (this.mapId === 'heaven' || this.mapId === 'reborn' || this.mapId === 'hell') {
      const o2 = ORIGIN[this.mapId];
      this.afterChars.filter((a) => a.place === this.mapId).forEach((a) => {
        const dx = root.position.x - o2.x - a.ch.root.position.x, dz = root.position.z - o2.z - a.ch.root.position.z;
        const want = Math.hypot(dx, dz) < 2.4 ? Math.atan2(dx, dz) : (a.ch.root.userData.face as number) ?? 0;
        a.ch.root.rotation.y += (want - a.ch.root.rotation.y) * Math.min(1, dt * 5);
        a.ch.update(t, dt);
      });
      this.guides[this.mapId]?.update(t, dt);
      this.taskObjs.forEach((g) => { g.rotation.y = t * 2; g.position.y = 0.9 + Math.sin(t * 3) * 0.08; });
    }
    if (this.mapId === 'office') this.officeChars.forEach((c) => c.update(t, dt));
    this.evidenceObjs.forEach((g, id) => { g.rotation.y = t * 1.5; g.position.y = 0.6 + Math.sin(t * 2.4 + id.length) * 0.06; });
    // 망자들은 가까이 오면 플레이어를 바라본다
    this.queue.forEach((q) => {
      const dx = root.position.x - q.ch.root.position.x, dz = root.position.z - q.ch.root.position.z;
      const want = Math.hypot(dx, dz) < 2.2 ? Math.atan2(dx, dz) : 0;
      q.ch.root.rotation.y += (want - q.ch.root.rotation.y) * Math.min(1, dt * 5);
      q.ch.update(t, dt);
    });
    // 기억 구슬·엽전
    this.orbObjs.forEach((g, id) => { g.position.y = (g.userData.baseY as number) + Math.sin(t * 2 + id.length) * 0.08; g.rotation.y = t; });
    for (const [id, c] of this.coinObjs) {
      c.rotation.y = t * 3;
      c.position.y = 0.45 + Math.sin(t * 3 + c.position.x) * 0.05;
      if (Math.hypot(c.position.x - root.position.x, c.position.z - root.position.z) < 0.6) {
        this.burst(c.position, '#ffd76a');
        this.scene.remove(c);
        this.coinObjs.delete(id);
        this.onCoin?.(id);
      }
    }
    // 가장 가까운 상호작용 대상 (맵별)
    const o = ORIGIN[this.mapId];
    const all: Interactable[] = PORTALS.filter((pt) => pt.map === this.mapId).map((pt) => ({ id: pt.id, kind: 'portal' as const, label: pt.label, x: pt.x + o.x, z: pt.z + o.z, r: pt.r }));
    if (this.mapId === 'jeoseung') {
      const ghost = this.ghosts[4]?.ch.root.position;
      all.push(
        ...this.queue.map((q, i) => ({ id: q.id, kind: 'soul' as const, label: i === 0 ? '말 걸기 (첫 번째 손님)' : '말 걸기', x: q.ch.root.position.x, z: q.ch.root.position.z, r: 1.05 })),
        ...[...this.orbObjs].map(([id, g]) => ({ id, kind: 'orb' as const, label: '기억 구슬 줍기', x: g.position.x, z: g.position.z, r: 0.95 })),
        { id: 'roster', kind: 'roster', label: '접수 명단 보기', x: 0, z: 1.35, r: 1.3 },
        { id: 'yeomra', kind: 'yeomra', label: '염라대왕께 말 걸기', x: -5.5, z: -2.5, r: 1.2 },
        { id: 'staff', kind: 'staff', label: '깨비에게 묻기', x: -5.9, z: -4.3, r: 1.1 },
        ...(ghost ? [{ id: 'ghost', kind: 'ghost' as const, label: '유령에게 말 걸기', x: ghost.x, z: ghost.z, r: 1.2 }] : []),
      );
    } else if (this.mapId === 'court') {
      all.push({ id: 'booth', kind: 'booth', label: '판결석에 앉기', x: SEAT.x + o.x, z: SEAT.z + o.z, r: 1.4 });
      all.push({ id: 'decorate', kind: 'decorate', label: '재판장 꾸미기', x: -4.6 + o.x, z: 3.6 + o.z, r: 1.2 });
    } else if (this.mapId === 'shop') {
      all.push({ id: 'merchant', kind: 'merchant', label: '구름 할멈과 거래하기', x: o.x, z: -1.2 + o.z, r: 1.3 });
    } else if (this.mapId === 'office') {
      const spots: Record<string, [number, number, string]> = { archive: [-8, -5.0, '기록 열람하기'], interrogation: [0, -3.9, '사전 면담하기'], evidence: [8, -5.6, '증거 분석하기'], waiting: [-8, 4.6, '대기실 소문 듣기'], lounge: [0, 4.0, '차 마시며 쉬기'], yeomra: [8, 5.2, '염라대왕께 업무 보고'] };
      OFFICE_ROOMS.forEach((r) => { const [x, z, label] = spots[r.id]; all.push({ id: r.id, kind: 'room', label, x: x + o.x, z: z + o.z, r: 1.6 }); });
    } else if (this.mapId === 'heaven' || this.mapId === 'reborn' || this.mapId === 'hell') {
      const m = this.mapId;
      all.push(...this.afterChars.filter((a) => a.place === m).map((a) => ({ id: a.id, kind: 'afterSoul' as const, label: '안부 묻기', x: a.ch.root.position.x + o.x, z: a.ch.root.position.z + o.z, r: 1.0 })));
      all.push(...[...this.taskObjs].filter(([, g]) => g.userData.place === m).map(([id, g]) => ({ id, kind: 'task' as const, label: '운영 과제', x: g.position.x + o.x, z: g.position.z + o.z, r: 1.0 })));
      const gp = GUIDE_POS[m];
      all.push({ id: 'guide-' + m, kind: 'guide', label: '안내인에게 묻기', x: gp[0] + o.x, z: gp[1] + o.z, r: 1.1 });
    } else if (this.mapId === 'iseung') {
      all.push(...this.livingChars.map((c) => ({ id: c.root.userData.npcId as string, kind: 'living' as const, label: `${c.root.userData.npcName}에게 말 걸기`, x: c.root.position.x, z: c.root.position.z, r: 1.15 })));
      all.push(...[...this.evidenceObjs].map(([id, g]) => ({ id, kind: 'evidence' as const, label: '조사하기', x: g.position.x + o.x, z: g.position.z + o.z, r: 1.0 })));
    }
    let best: Interactable | null = null, bd = Infinity;
    for (const it of all) {
      const d = Math.hypot(it.x - root.position.x, it.z - root.position.z);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    this.interactables = all;
    this.setNearest(best);
    this.updatePrompt(best, t);
  }

  // ───────────── 맵 · 이승 · 재판장 · 상점 ─────────────
  mapId: MapKey = 'jeoseung';
  mapGroups = {} as Record<MapKey, THREE.Group>;
  livingChars: Character[] = [];
  evidenceObjs = new Map<string, THREE.Group>();
  merchant!: Character;
  decorRoot = new THREE.Group();
  decorObjs: { uid: string; obj: THREE.Group }[] = [];
  decorList: { uid: string; itemId: string; x: number; z: number; rot: number; r: number }[] = [];
  setFx: Record<string, THREE.Object3D> = {};
  onPortal?: (to: MapKey) => void;

  buildMaps() {
    this.mapGroups.jeoseung = this.jeo;
    const isg = buildIseung();
    isg.group.position.copy(ORIGIN.iseung);
    this.scene.add(isg.group);
    this.mapGroups.iseung = isg.group;
    const court = buildCourt();
    court.group.position.copy(COURT);
    this.scene.add(court.group);
    this.mapGroups.court = court.group;
    this.boothStamp = court.stamp;
    court.group.add(this.decorRoot);
    const shop = buildShop();
    shop.position.copy(ORIGIN.shop);
    this.scene.add(shop);
    this.mapGroups.shop = shop;
    this.merchant = buildHuman(MERCHANT_LOOK, 13);
    this.merchant.setExpression('smile');
    this.merchant.root.position.set(0, 0.3, -3.0).add(ORIGIN.shop);
    this.scene.add(this.merchant.root);
    shop.userData.merchant = this.merchant;
    // 마당 출입문
    const sd = buildDoorway('雲堂', '#2f5a6a');
    sd.position.set(6.95, 0, -3.5);
    sd.rotation.y = -Math.PI / 2;
    this.jeo.add(sd);
    const cd = buildDoorway('公正堂', '#5a2a3a');
    cd.position.set(-8.75, 0, -6.4);
    cd.rotation.y = Math.PI / 2;
    this.jeo.add(cd);
    // 사후세계
    ([['heaven', buildHeaven()], ['reborn', buildReborn()], ['hell', buildHell()]] as ['heaven' | 'reborn' | 'hell', THREE.Group][]).forEach(([k, grp]) => {
      grp.position.copy(ORIGIN[k]);
      this.scene.add(grp);
      this.mapGroups[k] = grp;
      grp.traverse((c) => { if (c.name === 'wheel' || c.name === 'drift' || c.name === 'river') this.animObjs.push(c); });
      const guide = k === 'heaven' ? buildGhost(3, 1.3) : buildDokkaebi();
      const gp = GUIDE_POS[k];
      guide.root.position.set(gp[0], k === 'heaven' ? 1.4 : 0, gp[1]);
      guide.root.rotation.y = 0;
      grp.add(guide.root);
      this.guides[k] = guide;
    });
    const ag = buildAfterGate();
    ag.position.set(4.2, 0, -8.1);
    this.jeo.add(ag);
    const mg = buildMagicGate();
    mg.position.set(-4.4, 0, -7.9);
    this.jeo.add(mg);
    const od = buildDoorway('本館', '#5a2a3a');
    od.position.set(6.95, 0, 0.6);
    od.rotation.y = -Math.PI / 2;
    this.jeo.add(od);
    // 가장자리 채우기 (막다른 길이 비어 보이지 않게)
    dressPerimeter(this.jeo, MAP_DEF.jeoseung.bounds, 'jeoseung', [[0, -8.85, 11], [6.95, -3.5, 1.6], [6.95, 0.6, 1.6], [-8.75, -6.4, 1.6], [-9.35, -2.5, 2.4], [-4.4, -8.85, 2.5]], 3);
    dressPerimeter(this.mapGroups.iseung, MAP_DEF.iseung.bounds, 'village', [[-17.2, 0, 3.2], [-18.4, 0, 3.2]], 5);
    dressPerimeter(this.mapGroups.heaven, MAP_DEF.heaven.bounds, 'heaven', [[-7.6, 2.2, 2.2], [-8.75, 2.2, 2.2]], 7);
    dressPerimeter(this.mapGroups.reborn, MAP_DEF.reborn.bounds, 'reborn', [[5.8, -4.2, 2.2], [-5.8, -4.2, 2.2], [-6.2, 2.4, 2.2], [7.15, -4.2, 2.2], [-7.15, -4.2, 2.2], [-7.15, 2.4, 2.2]], 9);
    dressPerimeter(this.mapGroups.hell, MAP_DEF.hell.bounds, 'hell', [[7.4, 3.0, 2.2], [8.35, 3.0, 2.2]], 11);
    // 관청 본관
    const off = buildOffice();
    off.position.copy(ORIGIN.office);
    this.scene.add(off);
    this.mapGroups.office = off;
    const y2 = buildYeomra(YEOMRA_LOOK as unknown as CharacterLook);
    y2.root.position.set(8, 0, 7.0);
    y2.root.rotation.y = Math.PI;
    off.add(y2.root);
    this.officeChars.push(y2);
    const st2 = buildDokkaebi();
    st2.root.position.set(1.3, 0, 6.2);
    st2.root.rotation.y = Math.PI + 0.5;
    off.add(st2.root);
    this.officeChars.push(st2);
    [[-9.8, 3.6], [-6.2, 6.0], [-9.2, 6.0]].forEach(([x, z], i) => {
      const gh = buildGhost(20 + i, 1.0);
      gh.root.position.set(x, 0.85, z);
      gh.root.rotation.y = Math.PI;
      off.add(gh.root);
      this.officeChars.push(gh);
    });
    // 이승 사람들
    LIVING.forEach((n, i) => {
      const ch = buildHuman(n.look, 40 + i);
      ch.root.position.set(n.x, 0, n.z).add(ORIGIN.iseung);
      const face = n.z < 0 ? 0 : Math.PI;
      ch.root.rotation.y = face;
      ch.root.userData = { npcId: n.id, npcName: n.name, face };
      this.scene.add(ch.root);
      this.livingChars.push(ch);
    });
    this.applyMapVisibility('jeoseung');
  }

  applyMapVisibility(m: MapKey) {
    (Object.keys(this.mapGroups) as MapKey[]).forEach((k) => (this.mapGroups[k].visible = k === m));
    this.livingChars.forEach((c) => (c.root.visible = m === 'iseung'));
    if (this.merchant) this.merchant.root.visible = m === 'shop';
    const fog = { jeoseung: '#3d2c5c', iseung: '#3a3058', court: '#4a3048', shop: '#3a2c40', heaven: '#e8d8e0', reborn: '#2c3a4a', hell: '#4a1e28', office: '#3a2c3a' }[m];
    (this.scene.fog as THREE.FogExp2).density = m === 'jeoseung' ? 0.028 : m === 'iseung' ? 0.022 : m === 'heaven' ? 0.02 : m === 'office' ? 0.01 : 0.016;
    if (this.shotName === 'explore') this.setMood(m === 'heaven' ? 'dawn' : m === 'hell' ? 'hell' : 'night');
    this.moodTarget.fog = new THREE.Color(fog);
  }

  /** 탐색 중 맵 이동 */
  setMap(m: MapKey, spawn?: [number, number, number]) {
    this.mapId = m;
    if (this.shotName === 'explore') this.applyMapVisibility(m);
    if (spawn && this.player) {
      const o = ORIGIN[m];
      this.placePlayer(spawn[0] + o.x, spawn[1] + o.z, spawn[2]);
    }
    this.queue.forEach((q) => (q.ch.root.visible = this.shotName === 'explore' && m === 'jeoseung'));
    this.orbObjs.forEach((g) => (g.visible = m === 'jeoseung'));
    this.coinObjs.forEach((g) => (g.visible = m === 'jeoseung'));
    if (this.player && !this.transition) this.setForm(m === 'iseung' ? 0 : 1);
  }

  portalTarget(id: string) { return PORTALS.find((p) => p.id === id); }

  setEvidence(list: { id: string; x: number; z: number }[]) {
    const keep = new Set(list.map((e) => e.id));
    for (const [id, g] of this.evidenceObjs) if (!keep.has(id)) { this.burst(g.position, '#9ad8ff'); g.parent?.remove(g); this.evidenceObjs.delete(id); }
    list.forEach((e) => {
      if (this.evidenceObjs.has(e.id)) return;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#bfe8ff' })));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('dot'), color: '#7fc8ff', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.setScalar(1.0);
      g.add(halo);
      this.mapGroups.iseung.add(g);
      g.position.set(e.x, 0.6, e.z);
      this.evidenceObjs.set(e.id, g);
    });
  }

  animObjs: THREE.Object3D[] = [];
  officeChars: Character[] = [];
  guides = {} as Record<'heaven' | 'reborn' | 'hell', Character>;
  afterChars: { id: string; place: 'heaven' | 'reborn' | 'hell'; ch: Character; seed: number }[] = [];
  taskObjs = new Map<string, THREE.Group>();

  /** 판결받은 망자들을 사후세계에 배치 */
  setAfterlife(list: { id: string; look: CharacterLook; place: 'heaven' | 'reborn' | 'hell'; seed: number; upset: boolean }[]) {
    const key = (l: { id: string; place: string }) => `${l.id}@${l.place}`;
    const keep = new Set(list.map(key));
    this.afterChars = this.afterChars.filter((a) => { if (keep.has(key(a))) return true; a.ch.root.parent?.remove(a.ch.root); a.ch.dispose(); return false; });
    const used: Record<string, number> = { heaven: 0, reborn: 0, hell: 0 };
    list.forEach((l) => {
      let rec = this.afterChars.find((a) => key(a) === key(l));
      if (!rec) {
        const ch = buildHuman(l.look, l.seed);
        this.mapGroups[l.place].add(ch.root);
        rec = { id: l.id, place: l.place, ch, seed: l.seed };
        this.afterChars.push(rec);
      }
      const slot = AFTER_SLOTS[l.place][used[l.place]++ % AFTER_SLOTS[l.place].length];
      rec.ch.root.position.set(slot[0], 0, slot[1]);
      rec.ch.setExpression(l.upset ? 'sad' : l.place === 'hell' ? 'neutral' : 'happy');
      rec.ch.root.userData.face = Math.atan2(-slot[0], 2 - slot[1]) * 0.5;
    });
  }

  setTasks(list: { id: string; place: 'heaven' | 'reborn' | 'hell'; x: number; z: number }[]) {
    const keep = new Set(list.map((t) => t.id));
    for (const [id, g] of this.taskObjs) if (!keep.has(id)) { g.parent?.remove(g); this.taskObjs.delete(id); }
    list.forEach((t) => {
      if (this.taskObjs.has(t.id)) return;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.TetrahedronGeometry(0.2), new THREE.MeshBasicMaterial({ color: '#ffe7a8' })));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite('dot'), color: '#ffcf6a', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
      halo.scale.setScalar(1.2);
      g.add(halo);
      g.position.set(t.x, 0.9, t.z);
      g.userData.place = t.place;
      this.mapGroups[t.place].add(g);
      this.taskObjs.set(t.id, g);
    });
  }

  afterTalk(id: string, ms?: number) { this.afterChars.find((a) => a.id === id && a.place === this.mapId)?.ch.talk(ms); }

  livingTalk(id: string, ms?: number) { this.livingChars.find((c) => c.root.userData.npcId === id)?.talk(ms); }

  // ───── 재판장 꾸미기 ─────
  syncDecor(list: { uid: string; itemId: string; x: number; z: number; rot: number; r: number }[]) {
    this.decorList = list;
    const keep = new Set(list.map((d) => d.uid));
    this.decorObjs = this.decorObjs.filter((d) => { if (keep.has(d.uid)) return true; this.decorRoot.remove(d.obj); return false; });
    list.forEach((d) => {
      let rec = this.decorObjs.find((k) => k.uid === d.uid);
      if (!rec) { rec = { uid: d.uid, obj: buildItem(d.itemId) }; rec.obj.userData.uid = d.uid; this.decorRoot.add(rec.obj); this.decorObjs.push(rec); }
      rec.obj.position.set(d.x, 0, d.z);
      rec.obj.rotation.y = d.rot;
    });
    // 세트 효과
    const have = new Set(list.map((d) => d.itemId));
    Object.entries(SETS).forEach(([key, set]) => {
      const done = set.need.every((n) => have.has(n));
      if (done && !this.setFx[key]) {
        const N = 70, pos = new Float32Array(N * 3), r = rng(key.length * 9);
        for (let i = 0; i < N; i++) pos.set([(r() - 0.5) * 11, 0.4 + r() * 3.2, -5 + r() * 9], i * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.userData.base = pos.slice();
        const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softSprite('dot'), color: key === 'light' ? '#ffcf7a' : '#f8b8cc', size: key === 'light' ? 0.14 : 0.18, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        pts.name = 'setfx-' + key;
        this.decorRoot.add(pts);
        this.setFx[key] = pts;
      } else if (!done && this.setFx[key]) { this.decorRoot.remove(this.setFx[key]); delete this.setFx[key]; }
    });
  }

  /** 화면 좌표 → 재판장 바닥 좌표 (재판장 원점 기준) */
  pickFloor(clientX: number, clientY: number): { x: number; z: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) return null;
    return { x: hit.x - COURT.x, z: hit.z - COURT.z };
  }

  /** 배치 가능 검사: 바닥 범위·판결대·입구·다른 장식과의 충돌 */
  canPlace(x: number, z: number, r: number, ignoreUid?: string): boolean {
    if (x - r < -5.9 || x + r > 5.9 || z - r < -5.4 || z + r > 4.0) return false;
    if (x + r > -1.6 && x - r < 1.6 && z + r > -0.2 && z - r < 2.0) return false; // 판결대·판결석
    if (Math.hypot(x - 4.5, z - 4.0) < r + 0.9) return false; // 출입구
    if (Math.hypot(x - 0, z - (-0.2)) < r + 0.5) return false;
    return !this.decorList.some((d) => d.uid !== ignoreUid && Math.hypot(d.x - x, d.z - z) < d.r + r);
  }

  previewObj: THREE.Group | null = null;
  previewRing: THREE.Mesh | null = null;
  setPreview(itemId: string | null, x = 0, z = 0, rot = 0, ok = true, hideUid?: string) {
    this.decorObjs.forEach((d) => (d.obj.visible = d.uid !== hideUid));
    if (!itemId) {
      if (this.previewObj) { this.decorRoot.remove(this.previewObj); this.previewObj = null; }
      if (this.previewRing) { this.decorRoot.remove(this.previewRing); this.previewRing = null; }
      return;
    }
    if (!this.previewObj || this.previewObj.userData.itemId !== itemId) {
      if (this.previewObj) this.decorRoot.remove(this.previewObj);
      this.previewObj = buildItem(itemId);
      this.previewObj.userData.itemId = itemId;
      this.decorRoot.add(this.previewObj);
    }
    if (!this.previewRing) {
      this.previewRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 40), new THREE.MeshBasicMaterial({ color: '#7fe0c8', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
      this.previewRing.rotation.x = -Math.PI / 2;
      this.decorRoot.add(this.previewRing);
    }
    const item = SHOP.find((i) => i.id === itemId);
    const r = item?.radius ?? 0.5;
    this.previewRing.scale.setScalar(r / 0.5);
    (this.previewRing.material as THREE.MeshBasicMaterial).color.set(ok ? '#7fe0c8' : '#ff6a5a');
    this.previewRing.position.set(x, 0.04, z);
    this.previewObj.position.set(x, 0, z);
    this.previewObj.rotation.y = rot;
  }

  /** 아이템 썸네일 (같은 화풍 3D 렌더) */
  itemThumb(id: string): string {
    const key = 'item:' + id;
    const hit = this.portraitCache.get(key);
    if (hit) return hit;
    try {
      this.ensurePortraitRenderer();
      const r = this.portraitR!;
      r.setSize(256, 256, false);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#e9dcc2');
      scene.add(new THREE.HemisphereLight('#fff4e0', '#6a5070', 1.8));
      const key2 = new THREE.DirectionalLight('#fff0dc', 1.6);
      key2.position.set(2, 3, 3);
      scene.add(key2);
      const obj = buildItem(id);
      scene.add(obj);
      const box = new THREE.Box3().setFromObject(obj);
      const c = box.getCenter(new THREE.Vector3());
      const size = Math.max(...box.getSize(new THREE.Vector3()).toArray());
      const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 50);
      cam.position.set(c.x + size * 1.3, c.y + size * 1.0, c.z + size * 1.9);
      cam.lookAt(c);
      r.render(scene, cam);
      const url = r.domElement.toDataURL('image/jpeg', 0.9);
      r.setSize(480, 600, false);
      this.portraitCache.set(key, url);
      return url;
    } catch {
      return '';
    }
  }

  ensurePortraitRenderer() {
    if (this.portraitR) return;
    this.portraitR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
    this.portraitR.setPixelRatio(1);
    this.portraitR.setSize(480, 600, false);
    this.portraitR.outputColorSpace = THREE.SRGBColorSpace;
    this.portraitR.toneMapping = THREE.NoToneMapping;
  }

  /** 자동 이동 (안내 연출) */
  auto: { x: number; z: number; heading: number; done: () => void } | null = null;
  autoWalk(x: number, z: number, heading: number, done: () => void) {
    const o = ORIGIN[this.mapId];
    this.auto = { x: x + o.x, z: z + o.z, heading, done };
    this.inputLocked = true;
    this.moveInput = { x: 0, y: 0 };
  }

  /** 안내 대화용 연출 카메라 (맵 원점 기준 좌표) */
  cine: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
  setCine(pos: [number, number, number] | null, target?: [number, number, number]) {
    if (!pos || !target) { this.cine = null; return; }
    const o = ORIGIN[this.mapId];
    this.cine = { pos: V(...pos).add(o), target: V(...target).add(o) };
  }

  followShot(): Shot {
    const base = shotFor('explore', this.aspect());
    if (this.cine) return { pos: this.cine.pos.clone(), target: this.cine.target.clone(), fov: base.fov, centerY: 0.42 };
    const tr = this.transition;
    if (tr && !tr.switched) {
      // 연출 카메라: 캐릭터 뒤에서 관문을 정면으로 — 문 안으로 걸어 들어가는 모습
      const p = this.playerRoot.position;
      const away = V(tr.startPos.x - tr.gatePos.x, 0, tr.startPos.z - tr.gatePos.z).normalize();
      const k = Math.min(1, tr.t / 2.1);
      const pos = V(p.x, 0, p.z).add(away.clone().multiplyScalar(3.6 + k * 0.8)).add(V(0, 1.75 + k * 0.3, 0));
      const target = tr.gatePos.clone().add(V(0, 1.6, 0));
      return { pos, target, fov: base.fov, centerY: 0.5 };
    }
    const p = this.player ? this.playerRoot.position : V(0, 0, 0);
    // 걸음 흔들림·부유는 카메라에 전달하지 않는다 (점프만 일부 반영)
    this.followTarget.lerp(V(p.x, this.jumpY * 0.4, p.z), 0.12);
    const target = this.followTarget.clone().add(V(0, 1.05, 0));
    // 카메라 충돌: 줌인(거리 당기기) 대신 카메라를 위로 들어 올려 장애물 너머로 본다
    const dist = this.camDist;
    const grp = this.mapGroups[this.mapId];
    const blocked = (pitch: number): number => {
      if (!grp) return Infinity;
      const c = Math.cos(pitch);
      this.camRay.set(target, V(Math.sin(this.camYaw) * c, Math.sin(pitch), Math.cos(this.camYaw) * c));
      this.camRay.camera = this.camera;
      this.camRay.far = dist;
      for (const h of this.camRay.intersectObject(grp, true)) {
        const o = h.object as THREE.Mesh;
        if (o.name === '__outline' || (o as unknown as THREE.Sprite).isSprite || (o as unknown as THREE.Points).isPoints) continue;
        const mt = o.material as THREE.Material;
        if (mt && (mt.transparent || mt.side === THREE.BackSide)) continue;
        if (o.userData.noCam) continue;
        return h.distance;
      }
      return Infinity;
    };
    let lift = 0;
    let wantDist = dist;
    if (blocked(this.camPitch) < dist) {
      let found = false;
      for (const add of [0.15, 0.3, 0.45, 0.6]) {
        const pit = Math.min(1.25, this.camPitch + add);
        if (blocked(pit) >= dist) { lift = pit - this.camPitch; found = true; break; }
      }
      // 위로도 막혀 있으면(실내 천장 등) 아주 조금만 당긴다
      if (!found) { lift = 0.3; wantDist = Math.max(dist * 0.8, Math.min(dist, blocked(this.camPitch + 0.3) - 0.3)); }
    }
    this.camLift += (lift - this.camLift) * 0.08;
    this.camDistCur += (wantDist - this.camDistCur) * 0.06;
    const pit = this.camPitch + this.camLift;
    const cp = Math.cos(pit), sp2 = Math.sin(pit);
    const dir = V(Math.sin(this.camYaw) * cp, sp2, Math.cos(this.camYaw) * cp);
    const pos = target.clone().add(dir.multiplyScalar(this.camDistCur));
    pos.y = Math.max(0.35, pos.y);
    return { pos, target, fov: base.fov, centerY: 0.5 };
  }

  /** 이번 프레임에 화면상 이 3D 위치가 어디에 있는지 (말풍선 위치용) */
  screenPos(id: string): { x: number; y: number } | null {
    const q = this.queue.find((k) => k.id === id);
    const obj = q?.ch.root ?? (id === 'player' ? this.player?.root : null);
    if (!obj) return null;
    const v = obj.position.clone().add(V(0, 1.45, 0)).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.container.clientWidth, y: (-v.y * 0.5 + 0.5) * this.container.clientHeight };
  }

  // ───────────────────────── 엔딩용 '나' ─────────────────────────
  showSelf(look: CharacterLook | null) {
    if (this.selfChar) { this.scene.remove(this.selfChar.root); this.selfChar.dispose(); this.selfChar = null; }
    if (!look) return;
    const ch = buildHuman(look, 3);
    ch.root.position.set(0, 0, -4.6);
    ch.root.rotation.y = Math.PI;
    this.scene.add(ch.root);
    this.selfChar = ch;
  }

  // ───────────────────────── 초상화 ─────────────────────────
  /** 캐릭터를 같은 화풍으로 렌더해 카드용 초상화 이미지(dataURL)를 만든다 */
  portrait(id: string, look: CharacterLook | 'yeomra' | 'staff' | 'ghost', seed = 1, ghostForm = false): string {
    if (this.portraitR) this.portraitR.setSize(480, 600, false);
    const hit = this.portraitCache.get(id);
    if (hit) return hit;
    try {
      this.ensurePortraitRenderer();
      const scene = new THREE.Scene();
      scene.background = portraitBg();
      scene.add(new THREE.HemisphereLight('#efe2ff', '#5a3a50', 1.6));
      const key = new THREE.DirectionalLight('#fff0dc', 1.6);
      key.position.set(1.5, 2.5, 3);
      scene.add(key);
      const rim = new THREE.DirectionalLight('#c9a0ff', 1.0);
      rim.position.set(-2, 1, -2);
      scene.add(rim);
      let ch: Character;
      if (look === 'yeomra') ch = buildYeomra(YEOMRA_LOOK as unknown as CharacterLook);
      else if (look === 'staff') ch = buildDokkaebi();
      else if (look === 'ghost') ch = buildGhost(2, 1.3);
      else ch = buildHuman(look, seed);
      if (ghostForm) { ch.setGhost?.(1); scene.background = new THREE.Color('#2a2440'); }
      scene.add(ch.root);
      ch.update(0, 0);
      const head = ch.headWorld();
      const cam = new THREE.PerspectiveCamera(30, 480 / 600, 0.05, 20);
      const dist = look === 'staff' ? 1.25 : look === 'yeomra' ? 1.45 : look === 'ghost' ? 1.1 : 1.15;
      cam.position.set(head.x + 0.16, head.y + 0.02, head.z + dist);
      cam.lookAt(head.x, head.y - (look === 'staff' ? 0.12 : look === 'ghost' ? 0.02 : 0.13), head.z);
      this.portraitR!.render(scene, cam);
      const url = this.portraitR!.domElement.toDataURL('image/jpeg', 0.92);
      ch.dispose();
      this.portraitCache.set(id, url);
      return url;
    } catch {
      return '';
    }
  }

  // ───────────────────────── 루프 ─────────────────────────
  frame() {
    const dt = Math.min(0.1, this.clock.getDelta());
    const t = this.clock.elapsedTime;

    if (this.shotName === 'explore') {
      this.updateTransition(dt);
      this.updateExplore(t, dt);
      this.camTo = this.followShot();
    }
    // 카메라 전환
    if (this.camT < 1) {
      this.camT = Math.min(1, this.camT + dt / 1.3);
      const e = this.camT < 0.5 ? 4 * this.camT ** 3 : 1 - Math.pow(-2 * this.camT + 2, 3) / 2;
      this.applyCam({
        pos: this.camFrom.pos.clone().lerp(this.camTo.pos, e),
        target: this.camFrom.target.clone().lerp(this.camTo.target, e),
        fov: THREE.MathUtils.lerp(this.camFrom.fov, this.camTo.fov, e),
        centerY: THREE.MathUtils.lerp(this.camFrom.centerY, this.camTo.centerY, e),
      });
    } else {
      // 숨 쉬듯 미세한 카메라 흔들림
      const s = this.camTo;
      const k = this.shotName === 'explore' ? 0 : 1;
      const drift = V(Math.sin(t * 0.21) * 0.04 * k, Math.sin(t * 0.17) * 0.025 * k, 0);
      this.applyCam({ pos: s.pos.clone().add(drift), target: s.target, fov: s.fov, centerY: s.centerY });
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.6);
      const a = this.shake * this.shake * 0.06;
      this.camera.position.add(V((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, 0));
    }

    // 분위기 전환
    if (this.moodK < 1) this.moodK = Math.min(1, this.moodK + dt / 2.2);
    this.skyMat.uniforms.uMix.value = this.moodK;
    (this.scene.fog as THREE.FogExp2).color.lerp(this.moodTarget.fog, dt * 1.2);
    this.hemi.color.lerp(this.moodTarget.hemi, dt * 1.2);
    (this.paint.uniforms.uTint.value as THREE.Color).lerp(this.moodTarget.tint, dt * 1.2);

    // 망자 입장/퇴장
    if (this.soul) {
      const st = this.soulState;
      st.t += dt;
      const root = this.soul.root;
      if (st.mode === 'enter') {
        const k = Math.min(1, st.t / 0.9);
        const e = 1 - Math.pow(1 - k, 3);
        root.position.x = COURT.x + 2.4 * (1 - e);
        root.position.y = BOOTH_STEP + Math.abs(Math.sin(k * Math.PI * 3)) * 0.06 * (1 - k);
        root.rotation.y = -0.5 * (1 - e);
        if (k >= 1) st.mode = 'idle';
      } else if (st.mode === 'exit') {
        const k = Math.min(1, st.t / 1.8);
        if (st.verdict === '천국') { root.position.y = BOOTH_STEP + k * k * 3.2; root.rotation.y = k * 0.6; }
        else if (st.verdict === '지옥') { root.position.y = BOOTH_STEP - k * k * 2.4; root.rotation.z = Math.sin(t * 20) * 0.03 * (1 - k); }
        else if (st.verdict === '환생') { const s = Math.max(0.001, 1 - k) * 0.7; root.scale.setScalar(s); root.rotation.y = k * Math.PI * 4; root.position.y = BOOTH_STEP + k * 0.6; }
        else { root.position.x = COURT.x - k * 2.8; root.rotation.y = -0.9; }
      }
      this.soul.update(t, dt);
    }
    this.ambient.forEach((c) => c.update(t, dt));
    this.selfChar?.update(t, dt);
    this.ghosts.forEach(({ ch, path }) => { ch.root.position.copy(path(t)); ch.root.lookAt(this.camera.position.x, ch.root.position.y, this.camera.position.z); ch.update(t, dt); });

    // 도장 애니메이션
    if (this.stampAnim >= 0) {
      this.stampAnim += dt;
      const k = this.stampAnim;
      const y = k < 0.18 ? (k / 0.18) * 0.3 : k < 0.28 ? 0.3 - ((k - 0.18) / 0.1) * 0.3 : 0;
      this.boothStamp.position.y = 1.035 + y;
      this.paint.uniforms.uFlash.value = k > 0.26 && k < 0.6 ? (1 - (k - 0.26) / 0.34) * 0.12 : 0;
      (this.paint.uniforms.uFlashColor.value as THREE.Color).copy(this.stampColor);
      if (k > 0.6) { this.stampAnim = -1; this.paint.uniforms.uFlash.value = 0; }
    }

    // 초롱 흔들림
    this.ambientLanterns.forEach((l) => { l.rotation.z = Math.sin(t * 1.2 + (l.userData.swing ?? 0)) * 0.05; });
    this.lanternLights.forEach((l, i) => { l.intensity *= 1; l.distance = l.distance; l.color.setHSL(0.07, 1, 0.68 + Math.sin(t * 7 + i * 3) * 0.015); });

    // 반딧불
    const p = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.fireflies.geometry.userData.base as Float32Array;
    for (let i = 0; i < p.count; i++) {
      p.setXYZ(i, base[i * 3] + Math.sin(t * 0.3 + i) * 0.4, base[i * 3 + 1] + Math.sin(t * 0.5 + i * 1.7) * 0.3, base[i * 3 + 2] + Math.cos(t * 0.25 + i) * 0.4);
    }
    p.needsUpdate = true;
    (this.fireflies.material as THREE.PointsMaterial).opacity = 0.6 + Math.sin(t * 2) * 0.2;
    this.mist.forEach((s) => { s.position.x += s.userData.v * dt; if (s.position.x > 14) s.position.x = -14; });

    this.effects = this.effects.filter((e) => e.update(t, dt));
    this.sky.position.copy(this.camera.position);
    if (this.quality === 'high') {
      const fp = this.shotName === 'explore' ? this.playerRoot.position : this.currentTarget;
      this.moon.position.set(fp.x + 6, 14, fp.z + 8);
      this.moon.target.position.set(fp.x, 0, fp.z);
    }
    this.animObjs.forEach((o) => {
      if (!o.parent?.visible && !o.parent?.parent?.visible) return;
      if (o.name === 'wheel') o.rotation.z = t * 0.15;
      else if (o.name === 'drift') o.position.y += Math.sin(t * 0.8 + o.position.x) * 0.002;
      else if (o.name === 'river') ((o as THREE.Mesh).material as THREE.MeshToonMaterial).emissiveIntensity = 0.8 + Math.sin(t * 1.5) * 0.15;
    });
    if (this.mapGroups.court?.visible) this.decorObjs.forEach((d, i) => animateItem(d.obj, t, i));
    Object.values(this.setFx).forEach((fx) => {
      const pts = fx as THREE.Points;
      const p2 = pts.geometry.attributes.position as THREE.BufferAttribute;
      const b2 = pts.geometry.userData.base as Float32Array;
      for (let i = 0; i < p2.count; i++) p2.setXYZ(i, b2[i * 3] + Math.sin(t * 0.4 + i) * 0.3, b2[i * 3 + 1] + Math.sin(t * 0.7 + i * 2) * 0.25, b2[i * 3 + 2] + Math.cos(t * 0.3 + i) * 0.3);
      p2.needsUpdate = true;
    });
    if (this.merchant?.root.visible) this.merchant.update(t, dt);
    this.paint.uniforms.uTime.value = t;
    this.composer.render();
  }
}

let bgTex: THREE.Texture | null = null;
function portraitBg(): THREE.Texture {
  if (bgTex) return bgTex;
  const [c, ctx] = canvas(480, 600);
  ctx.scale(2, 2);
  ctx.drawImage(hanjiTexture('#e9dcc2').image as HTMLCanvasElement, 0, 0, 240, 300);
  const g = ctx.createRadialGradient(120, 110, 20, 120, 150, 200);
  g.addColorStop(0, 'rgba(255,240,220,0.6)');
  g.addColorStop(1, 'rgba(150,120,170,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 240, 300);
  // 흐릿한 전각 실루엣
  ctx.fillStyle = 'rgba(80,60,100,0.18)';
  ctx.beginPath(); ctx.moveTo(0, 210); ctx.quadraticCurveTo(120, 170, 240, 210); ctx.lineTo(240, 300); ctx.lineTo(0, 300); ctx.fill();
  bgTex = tex(c);
  return bgTex;
}

function readQuality(): 'high' | 'low' {
  try {
    const q = localStorage.getItem('jeoseung.quality');
    if (q === 'high' || q === 'low') return q;
  } catch { /* noop */ }
  return /Mobi|Android|iPhone/i.test(navigator.userAgent) && (navigator.hardwareConcurrency ?? 8) <= 4 ? 'low' : 'high';
}

export const world = new World();
if (import.meta.env.DEV) (window as unknown as { __world: World }).__world = world;
