import * as THREE from 'three';

/**
 * 수묵 수채화 후처리
 * - 휘도 소벨 → 먹선 번짐 (윤곽 강조)
 * - 수채 색 뭉침 + 종이 결
 * - 보랏빛 그림자 색보정 + 비네팅
 */
export const PaintShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    tGrain: { value: null as THREE.Texture | null },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTime: { value: 0 },
    uTint: { value: new THREE.Color(1, 1, 1) },
    uShadow: { value: new THREE.Color('#2a1a44') },
    uInk: { value: 0.55 },
    uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color('#ffffff') },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tGrain;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec3 uTint;
    uniform vec3 uShadow;
    uniform float uInk;
    uniform float uFlash;
    uniform vec3 uFlashColor;
    varying vec2 vUv;
    float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    void main() {
      vec2 px = 1.0 / uRes;
      // 종이 결로 살짝 일렁이는 UV (수채 번짐)
      vec2 grainUv = vUv * uRes / 512.0;
      float gr = texture2D(tGrain, grainUv).r;
      vec2 uv = vUv + (gr - 0.5) * px * 1.6;
      vec3 c = texture2D(tDiffuse, uv).rgb;
      // 소벨
      float tl = lum(texture2D(tDiffuse, uv + px * vec2(-1.0, 1.0)).rgb);
      float t  = lum(texture2D(tDiffuse, uv + px * vec2(0.0, 1.0)).rgb);
      float tr = lum(texture2D(tDiffuse, uv + px * vec2(1.0, 1.0)).rgb);
      float l  = lum(texture2D(tDiffuse, uv + px * vec2(-1.0, 0.0)).rgb);
      float r  = lum(texture2D(tDiffuse, uv + px * vec2(1.0, 0.0)).rgb);
      float bl = lum(texture2D(tDiffuse, uv + px * vec2(-1.0, -1.0)).rgb);
      float b  = lum(texture2D(tDiffuse, uv + px * vec2(0.0, -1.0)).rgb);
      float br = lum(texture2D(tDiffuse, uv + px * vec2(1.0, -1.0)).rgb);
      float gx = -tl - 2.0 * l - bl + tr + 2.0 * r + br;
      float gy = -tl - 2.0 * t - tr + bl + 2.0 * b + br;
      float edge = smoothstep(0.08, 0.5, sqrt(gx * gx + gy * gy));
      // 수채: 색 뭉침 + 테두리 진하게
      vec3 pooled = floor(c * 10.0 + 0.5) / 10.0;
      c = mix(c, pooled, 0.12);
      c *= 1.0 - edge * uInk * 0.45;
      // 그림자 보라 / 하이라이트 따뜻하게
      float L = lum(c);
      c = mix(c, c * 0.6 + uShadow * 0.55, (1.0 - smoothstep(0.0, 0.45, L)) * 0.35);
      c += vec3(0.04, 0.02, -0.01) * smoothstep(0.55, 1.0, L);
      // 종이 결
      c *= 0.94 + gr * 0.12;
      c *= uTint;
      // 비네팅
      vec2 d = vUv - 0.5;
      float vig = smoothstep(0.85, 0.25, length(d * vec2(1.0, 1.25)));
      c = mix(uShadow * 0.35, c, 0.55 + 0.45 * vig);
      c = mix(c, uFlashColor, uFlash);
      gl_FragColor = vec4(c, 1.0);
    }`,
};
