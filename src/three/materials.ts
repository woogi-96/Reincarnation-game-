import * as THREE from 'three';

/** 수채화 톤 셰이딩용 그라데이션 맵 (부드러운 4단계) */
let gradientMap: THREE.DataTexture | null = null;
export function toonGradient(): THREE.DataTexture {
  if (gradientMap) return gradientMap;
  const steps = [118, 168, 212, 242, 255];
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((v, i) => data.set([v, v, v, 255], i * 4));
  gradientMap = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  gradientMap.minFilter = THREE.NearestFilter;
  gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.generateMipmaps = false;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

export interface ToonOpts {
  map?: THREE.Texture | null;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
}

const toonCache = new Map<string, THREE.MeshToonMaterial>();
/** 색상만 다른 툰 재질은 공유한다 */
export function toon(color: THREE.ColorRepresentation, opts: ToonOpts = {}): THREE.MeshToonMaterial {
  const key = opts.map || opts.transparent || opts.emissive ? '' : `${new THREE.Color(color).getHexString()}_${opts.side ?? 0}`;
  if (key && toonCache.has(key)) return toonCache.get(key)!;
  const m = new THREE.MeshToonMaterial({
    color,
    gradientMap: toonGradient(),
    map: opts.map ?? null,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  addRim(m);
  if (key) toonCache.set(key, m);
  return m;
}

/** 림 라이트 — 가장자리가 은은하게 빛나는 3D 일러스트 질감 (배경 유령과 같은 느낌) */
export function addRim(m: THREE.MeshToonMaterial, strength = 0.32) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float rimF = pow(1.0 - clamp(abs(dot(normalize(normal), vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 2.6);
       outgoingLight += vec3(0.62, 0.52, 0.86) * rimF * ${strength.toFixed(2)};
       outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.03, 1.0, 1.04) + 0.025, 0.6);
       #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => 'rim' + strength;
}

/** 먹선(외곽선) — 뒷면을 법선 방향으로 부풀리는 inverted hull */
const outlineCache = new Map<string, THREE.ShaderMaterial>();
export function outlineMaterial(width = 0.006, color = '#1d1426'): THREE.ShaderMaterial {
  const key = `${width}_${color}`;
  if (outlineCache.has(key)) return outlineCache.get(key)!;
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([
      THREE.UniformsLib.fog,
      { uWidth: { value: width }, uColor: { value: new THREE.Color(color) } },
    ]),
    vertexShader: /* glsl */ `
      uniform float uWidth;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position + normal * uWidth;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide,
    fog: true,
  });
  outlineCache.set(key, m);
  return m;
}

/** 메시에 먹선을 덧붙인다 (지오메트리 공유) */
export function addOutline(mesh: THREE.Mesh, width = 0.006, color?: string): THREE.Mesh {
  const o = new THREE.Mesh(mesh.geometry, outlineMaterial(width, color));
  o.name = '__outline';
  o.renderOrder = -1;
  o.raycast = () => {};
  mesh.add(o);
  return o;
}

/** 그룹 안의 모든 메시에 외곽선 */
export function outlineAll(root: THREE.Object3D, width = 0.006, color?: string) {
  const targets: THREE.Mesh[] = [];
  root.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && c.name !== '__outline' && !c.userData.noOutline && !m.children.some((k) => k.name === '__outline')) targets.push(m);
  });
  targets.forEach((m) => addOutline(m, (m.userData.outlineWidth as number) ?? width, color));
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, opts: { pos?: [number, number, number]; rot?: [number, number, number]; scale?: [number, number, number] | number; name?: string; noOutline?: boolean; outlineWidth?: number } = {}): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  if (opts.pos) m.position.set(...opts.pos);
  if (opts.rot) m.rotation.set(...opts.rot);
  if (opts.scale !== undefined) typeof opts.scale === 'number' ? m.scale.setScalar(opts.scale) : m.scale.set(...opts.scale);
  if (opts.name) m.name = opts.name;
  if (opts.noOutline) m.userData.noOutline = true;
  if (opts.outlineWidth !== undefined) m.userData.outlineWidth = opts.outlineWidth;
  return m;
}

export function shade(hex: string, amt: number): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return '#' + c.getHexString();
}
