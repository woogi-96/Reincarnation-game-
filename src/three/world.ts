import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { CharacterLook, Verdict } from '../data/types';
import { YEOMRA_LOOK } from '../data/days';
import { buildBlossomTree, buildBooth, buildGate, buildHall, buildLantern, buildStoneLantern, buildThrone } from './architecture';
import { buildDokkaebi, buildGhost, buildHuman, buildYeomra, type Character } from './character';
import type { Expression } from './face';
import { mesh, toon } from './materials';
import { PaintShader } from './post';
import { canvas, hanjiTexture, irworobongdoTexture, mountainTexture, paperGrainTexture, rng, skyTexture, softSprite, stoneTexture, tex } from './textures';

export type ShotName = 'title' | 'memo' | 'play' | 'dayEnd' | 'ending' | 'explore';
export type Mood = 'night' | 'dawn' | 'hell' | 'gray';

interface Shot { pos: THREE.Vector3; target: THREE.Vector3; fov: number; centerY: number }

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const THRONE_POS = V(-7.5, 0, -2.5);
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
        ? { pos: V(0, 1.6, 1.6), target: V(0, 1.47, 0), fov: 56, centerY: 0.26 }
        : { pos: V(0, 1.5, 2.3), target: V(0, 1.3, 0), fov: 38, centerY: 0.5 };
    case 'explore':
      return { pos: V(0, 4, 6), target: V(0, 1, 0), fov: portrait ? 58 : 48, centerY: portrait ? 0.42 : 0.5 };
    case 'ending':
      return portrait
        ? { pos: V(0.5, 1.3, -1.6), target: V(0, 2.6, -12), fov: 60, centerY: 0.45 }
        : { pos: V(1.2, 1.4, -1.4), target: V(0, 2.4, -12), fov: 46, centerY: 0.5 };
  }
}

interface Effect { update(t: number, dt: number): boolean; kill?: () => void }

export type InteractKind = 'soul' | 'orb' | 'booth' | 'yeomra' | 'staff' | 'ghost';
export interface Interactable { id: string; kind: InteractKind; label: string; x: number; z: number; r: number }
export interface OrbSpec { id: string; x: number; z: number; color: string }
export interface CoinSpec { id: string; x: number; z: number }

/** 탐색 가능 구역과 장애물 (마당) */
const BOUNDS = { x0: -8.6, x1: 6.8, z0: -8.1, z1: 2.7 };
const RECTS: [number, number, number, number][] = [
  [-1.4, 0.12, 1.4, 0.82], // 창구 카운터
  [-9.4, -3.9, -5.85, -1.15], // 염라 집무석
];
const CIRCLES: [number, number, number][] = [
  ...[-2.5, -6.7].flatMap((z) => [[-2.6, z, 0.45], [2.6, z, 0.45]] as [number, number, number][]),
  [5.5, -6, 0.6],
];
const SEAT = V(0, 0, 1.35);

export class World {
  renderer!: THREE.WebGLRenderer;
  scene = new THREE.Scene();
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
    this.buildLights();
    this.buildSky();
    this.buildLand();
    this.buildArchitecture();
    this.buildCast();
    this.buildParticles();

    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.55, 0.82);
    this.composer.addPass(this.bloom);
    this.paint = new ShaderPass(PaintShader);
    this.paint.uniforms.tGrain.value = paperGrainTexture();
    paperGrainTexture().wrapS = paperGrainTexture().wrapT = THREE.RepeatWrapping;
    this.composer.addPass(this.paint);
    this.composer.addPass(new OutputPass());

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.shot = shotFor('title', this.aspect());
    this.camTo = this.shot;
    this.applyCam(this.shot);
    this.running = true;
    r.setAnimationLoop(() => this.frame());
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
      this.scene.add(l);
      this.lanternLights.push(l);
      return l;
    };
    warm(0.9, 2.1, 1.2, 3.5, 5); // 창구 등불
    warm(-1.6, 2.4, -0.6, 2.5, 6);
    warm(0, 3.2, -7.6, 8, 10); // 관문
    warm(-5.6, 2.4, -2.0, 5, 6); // 집무석
    const fill = new THREE.PointLight('#ffe2c8', 1.6, 5, 1.4);
    fill.position.set(-5.6, 2.2, -3.2);
    this.scene.add(fill);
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
      this.scene.add(m);
    });
    // 마당
    const ground = mesh(new THREE.CircleGeometry(60, 48), toon('#ffffff', { map: stoneTexture() }), { rot: [-Math.PI / 2, 0, 0], noOutline: true });
    this.scene.add(ground);
    // 안개 바다 (먼 곳)
    const seaT = mountainTexture('#cbb6dc', 21, 12);
    const sea = new THREE.Mesh(new THREE.CylinderGeometry(55, 55, 10, 48, 1, true), new THREE.MeshBasicMaterial({ map: seaT, transparent: true, side: THREE.BackSide, opacity: 0.55, depthWrite: false }));
    sea.position.y = 1;
    this.scene.add(sea);
  }

  buildArchitecture() {
    // 정전
    const main = buildHall({ bays: 5, bayW: 2.2, depth: 4.2, colH: 3.6, roofH: 2.4, plaque: '閻羅殿', base: 1.0 });
    main.position.set(0, 0, -24);
    this.scene.add(main);
    for (const s of [-1, 1]) {
      const side = buildHall({ bays: 3, bayW: 2.0, depth: 3, colH: 2.8, roofH: 1.6 });
      side.position.set(s * 11, 0, -15);
      side.rotation.y = -s * Math.PI / 2;
      this.scene.add(side);
    }
    // 관문
    const gate = buildGate();
    gate.position.set(0, 0, -9);
    this.scene.add(gate);
    for (const s of [-1, 1]) {
      const l = buildLantern(1.4);
      l.position.set(s * 1.25, 3.0, -7.85);
      l.userData.swing = s;
      this.scene.add(l);
      this.ambientLanterns.push(l);
    }
    // 석등 길
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const sl = buildStoneLantern();
      sl.position.set(s * 2.6, 0, -2.5 - i * 4.2);
      this.scene.add(sl);
    }
    // 줄에 매단 초롱
    for (let i = 0; i < 7; i++) {
      const l = buildLantern(0.7, i % 2 ? '#e0582e' : '#d8432e');
      l.position.set(-3 + i, 4.3 - Math.sin((i / 6) * Math.PI) * 0.6, -6);
      l.userData.swing = i;
      this.scene.add(l);
      this.ambientLanterns.push(l);
    }
    // 창구
    const booth = buildBooth();
    this.scene.add(booth.group);
    this.boothStamp = booth.stamp;
    this.boothUpper = booth.upper;
    const bl = buildLantern(0.85);
    bl.position.set(1.05, 2.05, 0.7);
    bl.userData.swing = 3;
    this.scene.add(bl);
    this.boothLantern = bl;
    this.ambientLanterns.push(bl);
    // 매화
    const t1 = buildBlossomTree(3);
    t1.position.set(5.5, 0, -6);
    this.scene.add(t1);
    const t2 = buildBlossomTree(8);
    t2.position.set(-5.2, 0, -10);
    t2.scale.setScalar(0.9);
    this.scene.add(t2);
    // 염라 집무석
    const throne = buildThrone(irworobongdoTexture());
    throne.position.copy(THRONE_POS);
    throne.rotation.y = Math.PI / 2;
    this.scene.add(throne);
    const tl = buildLantern(0.9);
    tl.position.set(THRONE_POS.x + 1.2, 2.5, THRONE_POS.z + 1.3);
    this.scene.add(tl);
    this.ambientLanterns.push(tl);
  }
  ambientLanterns: THREE.Group[] = [];
  boothUpper!: THREE.Group;
  boothLantern!: THREE.Group;

  buildCast() {
    this.yeomra = buildYeomra(YEOMRA_LOOK as unknown as CharacterLook);
    this.yeomra.root.position.set(THRONE_POS.x - 0.2, 0.4, THRONE_POS.z);
    this.yeomra.root.rotation.y = Math.PI / 2;
    this.scene.add(this.yeomra.root);
    this.ambient.push(this.yeomra);

    this.staff = buildDokkaebi();
    this.staff.root.position.set(THRONE_POS.x + 1.0, 0.4, THRONE_POS.z - 1.15);
    this.staff.root.rotation.y = Math.PI / 2 - 0.5;
    this.scene.add(this.staff.root);
    this.ambient.push(this.staff);

    // 유령들
    const paths: ((t: number) => THREE.Vector3)[] = [
      (t) => V(-1.6 + Math.sin(t * 0.4) * 0.6, 2.3 + Math.sin(t * 1.3) * 0.15, -6.5 + Math.cos(t * 0.4) * 0.5),
      (t) => V(1.9 + Math.sin(t * 0.3 + 2) * 0.5, 1.6 + Math.sin(t * 1.1) * 0.15, -5.2),
      (t) => V(-2.4 + Math.sin(t * 0.25) * 1.2, 1.9 + Math.sin(t * 0.9) * 0.2, -1.8),
      (t) => V(3.4 + Math.cos(t * 0.2) * 1.5, 2.6 + Math.sin(t * 1.4) * 0.2, -11 + Math.sin(t * 0.2) * 1.5),
      (t) => V(-4.5 + Math.sin(t * 0.3) * 0.8, 1.5 + Math.sin(t * 1.2) * 0.2, -3.6),
    ];
    paths.forEach((p, i) => {
      const g = buildGhost(i, i === 1 ? 1.4 : 1.0 + (i % 3) * 0.15);
      this.scene.add(g.root);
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
    this.scene.add(stampGhost.root);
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
    this.scene.add(this.fireflies);
    const mt = softSprite('mist');
    for (let i = 0; i < 22; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, color: '#cdb8e8', transparent: true, opacity: 0.28, depthWrite: false }));
      s.position.set((r() - 0.5) * 24, 0.4 + r() * 0.8, -r() * 24 - 1);
      s.scale.set(5 + r() * 4, 1.6 + r(), 1);
      s.userData.v = 0.1 + r() * 0.2;
      this.scene.add(s);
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
    ch.root.position.set(2.4, BOOTH_STEP, 0);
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
  yeomraTalk(ms?: number) { this.yeomra.talk(ms); this.staff.talk(ms); }
  queueTalk(id: string, ms?: number) { this.queue.find((q) => q.id === id)?.ch.talk(ms); }
  yeomraExpression(e: Expression) { this.yeomra.setExpression(e); }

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

  ensurePlayer(look: CharacterLook) {
    if (this.player) return;
    const ch = buildHuman(look, 3);
    ch.root.position.set(1.9, 0, 1.6);
    ch.root.visible = false;
    this.scene.add(ch.root);
    this.player = ch;
    this.followTarget.copy(ch.root.position);
  }

  setExploreActive(on: boolean) {
    if (this.player) this.player.root.visible = on;
    if (this.boothUpper) { this.boothUpper.visible = !on; this.boothLantern.visible = !on; }
    this.queue.forEach((q) => (q.ch.root.visible = on));
    if (!on) { this.moveInput = { x: 0, y: 0 }; this.setNearest(null); }
  }

  placePlayer(x: number, z: number, heading = Math.PI) {
    if (!this.player) return;
    this.player.root.position.set(x, 0, z);
    this.playerHeading = heading;
    this.player.root.rotation.y = heading;
    this.followTarget.copy(this.player.root.position);
  }

  setMoveInput(x: number, y: number) {
    const l = Math.hypot(x, y);
    this.moveInput = l > 1 ? { x: x / l, y: y / l } : { x, y };
  }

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

  setNearest(it: Interactable | null) {
    const id = it ? it.id : null;
    if (id === this.nearestId) return;
    this.nearestId = id;
    this.onNearest?.(it);
  }

  collide(p: THREE.Vector3) {
    const R = 0.3;
    p.x = THREE.MathUtils.clamp(p.x, BOUNDS.x0, BOUNDS.x1);
    p.z = THREE.MathUtils.clamp(p.z, BOUNDS.z0, BOUNDS.z1);
    for (const [x0, z0, x1, z1] of RECTS) {
      if (p.x > x0 - R && p.x < x1 + R && p.z > z0 - R && p.z < z1 + R) {
        const dl = p.x - (x0 - R), dr = x1 + R - p.x, dt = p.z - (z0 - R), db = z1 + R - p.z;
        const m = Math.min(dl, dr, dt, db);
        if (m === dl) p.x = x0 - R; else if (m === dr) p.x = x1 + R; else if (m === dt) p.z = z0 - R; else p.z = z1 + R;
      }
    }
    for (const [cx, cz, r] of [...CIRCLES, ...this.queue.map((q) => [q.ch.root.position.x, q.ch.root.position.z, 0.28] as [number, number, number])]) {
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), m = r + R;
      if (d < m && d > 1e-4) { p.x = cx + (dx / d) * m; p.z = cz + (dz / d) * m; }
    }
  }

  updateExplore(t: number, dt: number) {
    const pl = this.player;
    if (!pl) return;
    const root = pl.root;
    const { x, y } = this.moveInput;
    const moving = Math.hypot(x, y) > 0.08;
    if (moving) {
      const speed = 2.7;
      const next = root.position.clone().add(V(x * speed * dt, 0, -y * speed * dt));
      this.collide(next);
      root.position.copy(next);
      const want = Math.atan2(x, -y);
      let d = want - this.playerHeading;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      this.playerHeading += d * Math.min(1, dt * 12);
      this.walkPhase += dt * 11;
    } else this.walkPhase = 0;
    root.rotation.y = this.playerHeading;
    root.position.y = moving ? Math.abs(Math.sin(this.walkPhase)) * 0.06 : 0;
    root.rotation.z = moving ? Math.sin(this.walkPhase) * 0.05 : 0;
    pl.update(t, dt);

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
    // 가장 가까운 상호작용 대상
    const ghost = this.ghosts[4]?.ch.root.position;
    const all: Interactable[] = [
      ...this.queue.map((q, i) => ({ id: q.id, kind: 'soul' as const, label: i === 0 ? '말 걸기 (첫 번째 손님)' : '말 걸기', x: q.ch.root.position.x, z: q.ch.root.position.z, r: 1.05 })),
      ...[...this.orbObjs].map(([id, g]) => ({ id, kind: 'orb' as const, label: '기억 구슬 줍기', x: g.position.x, z: g.position.z, r: 0.95 })),
      { id: 'booth', kind: 'booth', label: '창구에 앉기', x: SEAT.x, z: SEAT.z, r: 1.4 },
      { id: 'yeomra', kind: 'yeomra', label: '염라대왕께 말 걸기', x: -5.5, z: -2.5, r: 1.2 },
      { id: 'staff', kind: 'staff', label: '깨비에게 말 걸기', x: -5.9, z: -4.3, r: 1.1 },
      ...(ghost ? [{ id: 'ghost', kind: 'ghost' as const, label: '유령에게 말 걸기', x: ghost.x, z: ghost.z, r: 1.2 }] : []),
    ];
    let best: Interactable | null = null, bd = Infinity;
    for (const it of all) {
      const d = Math.hypot(it.x - root.position.x, it.z - root.position.z);
      if (d < it.r && d < bd) { bd = d; best = it; }
    }
    this.interactables = all;
    this.setNearest(best);
  }

  followShot(): Shot {
    const base = shotFor('explore', this.aspect());
    const p = this.player ? this.player.root.position : V(0, 0, 0);
    this.followTarget.lerp(V(p.x, 0, p.z), 0.12);
    const f = this.followTarget;
    const portrait = this.aspect() < 0.8;
    return { pos: V(f.x * 0.85, portrait ? 5.0 : 4.4, f.z + (portrait ? 4.6 : 4.4)), target: V(f.x, 0.6, f.z - 0.5), fov: base.fov, centerY: base.centerY };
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
  portrait(id: string, look: CharacterLook | 'yeomra' | 'staff' | 'ghost', seed = 1): string {
    const hit = this.portraitCache.get(id);
    if (hit) return hit;
    try {
      if (!this.portraitR) {
        this.portraitR = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: false });
        this.portraitR.setPixelRatio(1);
        this.portraitR.setSize(480, 600, false);
        this.portraitR.outputColorSpace = THREE.SRGBColorSpace;
        this.portraitR.toneMapping = THREE.NoToneMapping;
      }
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
      scene.add(ch.root);
      ch.update(0, 0);
      const head = ch.headWorld();
      const cam = new THREE.PerspectiveCamera(30, 480 / 600, 0.05, 20);
      const dist = look === 'staff' ? 1.25 : look === 'yeomra' ? 1.45 : look === 'ghost' ? 1.1 : 1.15;
      cam.position.set(head.x + 0.16, head.y + 0.02, head.z + dist);
      cam.lookAt(head.x, head.y - (look === 'staff' ? 0.12 : look === 'ghost' ? 0.02 : 0.13), head.z);
      this.portraitR.render(scene, cam);
      const url = this.portraitR.domElement.toDataURL('image/jpeg', 0.92);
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
      const k = this.shotName === 'explore' ? 0.3 : 1;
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
        root.position.x = 2.4 * (1 - e);
        root.position.y = BOOTH_STEP + Math.abs(Math.sin(k * Math.PI * 3)) * 0.06 * (1 - k);
        root.rotation.y = -0.5 * (1 - e);
        if (k >= 1) st.mode = 'idle';
      } else if (st.mode === 'exit') {
        const k = Math.min(1, st.t / 1.8);
        if (st.verdict === '천국') { root.position.y = BOOTH_STEP + k * k * 3.2; root.rotation.y = k * 0.6; }
        else if (st.verdict === '지옥') { root.position.y = BOOTH_STEP - k * k * 2.4; root.rotation.z = Math.sin(t * 20) * 0.03 * (1 - k); }
        else if (st.verdict === '환생') { const s = Math.max(0.001, 1 - k) * 0.7; root.scale.setScalar(s); root.rotation.y = k * Math.PI * 4; root.position.y = BOOTH_STEP + k * 0.6; }
        else { root.position.x = -k * 2.8; root.rotation.y = -0.9; }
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

export const world = new World();
if (import.meta.env.DEV) (window as unknown as { __world: World }).__world = world;
