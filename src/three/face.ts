import * as THREE from 'three';
import type { CharacterLook } from '../data/types';
import { canvas, tex } from './textures';
import { shade } from './materials';

/**
 * 얼굴 텍스처 (수채 일러스트 풍)
 * 머리 구(Sphere)의 UV 에 그린다. u=0.25 가 정면(+z) → 캔버스 x=256.
 * 1° ≈ 2.844px. 위도 0°(적도) = y 256.
 */
export type Expression = 'neutral' | 'smile' | 'nervous' | 'panic' | 'sad' | 'smug' | 'angry' | 'happy';

export interface FaceState {
  expr: Expression;
  blink?: boolean;
  talk?: boolean;
}

const W = 1024, H = 512, CX = 256;
const D = 2.844; // px per degree
const LAT = (deg: number) => 256 - deg * D;
const LON = (deg: number) => CX + deg * D;

interface FaceSpec {
  look: Pick<CharacterLook, 'gender' | 'age' | 'skin' | 'hair' | 'eyes' | 'brows' | 'blush' | 'scar'> & { iris?: string; kind?: 'human' | 'dokkaebi' | 'ghost' | 'dog' };
}

const texCache = new Map<string, THREE.CanvasTexture>();

export function faceTexture(spec: FaceSpec['look'], st: FaceState): THREE.CanvasTexture {
  const key = JSON.stringify(spec) + st.expr + (st.blink ? 'b' : '') + (st.talk ? 't' : '');
  const hit = texCache.get(key);
  if (hit) return hit;
  const [c, ctx] = canvas(W, H);
  paintFace(ctx, spec, st);
  const t = tex(c);
  texCache.set(key, t);
  return t;
}

function paintFace(ctx: CanvasRenderingContext2D, look: FaceSpec['look'], st: FaceState) {
  const kind = look.kind ?? 'human';
  const skin = look.skin;
  // 피부 바탕 + 은은한 수채 음영
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(CX, LAT(-5), 20, CX, LAT(-5), 260);
  g.addColorStop(0, shade(skin, 0.04));
  g.addColorStop(1, shade(skin, -0.03));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (kind === 'ghost' || kind === 'dog' || kind === 'dokkaebi') {
    paintCute(ctx, look, st, kind);
    return;
  }

  const fem = look.gender === 'f';
  const old = look.age === 'old';
  const eyeType = look.eyes ?? 'round';
  const expr = st.expr;

  // 볼 홍조
  if (look.blush || fem || expr === 'smile' || expr === 'happy') {
    for (const s of [-1, 1]) {
      const bx = LON(s * 27), by = LAT(-17);
      const rg = ctx.createRadialGradient(bx, by, 2, bx, by, 34);
      rg.addColorStop(0, 'rgba(232,120,120,0.42)');
      rg.addColorStop(1, 'rgba(232,120,120,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(bx - 40, by - 40, 80, 80);
    }
  }
  if (expr === 'nervous' || expr === 'panic') {
    // 창백한 이마 그늘
    const pg = ctx.createLinearGradient(0, LAT(30), 0, LAT(8));
    pg.addColorStop(0, 'rgba(120,120,190,0.25)');
    pg.addColorStop(1, 'rgba(120,120,190,0)');
    ctx.fillStyle = pg;
    ctx.fillRect(LON(-40), LAT(30), 80 * D, 22 * D);
  }

  const line = '#2a1a1c';
  const browCol = shade(look.hair, -0.08);

  // ── 눈
  const eyeW = (fem ? 22 : 20) * D * (eyeType === 'sharp' ? 1.05 : 1);
  let eyeH = (fem ? 17 : 14) * D;
  if (eyeType === 'sharp') eyeH *= 0.78;
  if (eyeType === 'tired') eyeH *= 0.85;
  if (old) eyeH *= 0.85;
  const eyeY = LAT(-1);
  for (const s of [-1, 1]) {
    const ex = LON(s * 22);
    drawEye(ctx, ex, eyeY, eyeW, eyeH, s, { fem, old, eyeType, expr, blink: !!st.blink, iris: look.iris ?? (old ? '#4a3428' : '#3d2418') });
  }

  // ── 눈썹
  const bw = look.brows === 'thick' ? 7 : look.brows === 'thin' ? 3 : 4.6;
  for (const s of [-1, 1]) {
    let inner = LAT(13), outer = LAT(14.5), mid = LAT(16.5);
    if (expr === 'nervous' || expr === 'sad' || expr === 'panic') { inner = LAT(17.5); outer = LAT(12.5); mid = LAT(17); }
    if (expr === 'angry') { inner = LAT(10); outer = LAT(16); mid = LAT(14); }
    if (expr === 'smug' && s === 1) { inner = LAT(16); outer = LAT(18); mid = LAT(20); }
    if (expr === 'smile' || expr === 'happy') { inner = LAT(15); outer = LAT(15); mid = LAT(18); }
    ctx.strokeStyle = browCol;
    ctx.lineCap = 'round';
    ctx.lineWidth = bw * D * 0.5;
    ctx.beginPath();
    ctx.moveTo(LON(s * 9), inner);
    ctx.quadraticCurveTo(LON(s * 20), mid, LON(s * 31), outer);
    ctx.stroke();
    // 붓 끝
    ctx.lineWidth = bw * D * 0.25;
    ctx.beginPath();
    ctx.moveTo(LON(s * 30), outer);
    ctx.lineTo(LON(s * 34), outer + 4);
    ctx.stroke();
  }

  // ── 코 (그림자 한 획) — 3D 코가 따로 있음
  ctx.strokeStyle = shade(skin, -0.18);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(LON(-3), LAT(-17));
  ctx.quadraticCurveTo(LON(0), LAT(-19), LON(3), LAT(-17));
  ctx.stroke();

  // ── 주름
  if (old) {
    ctx.strokeStyle = shade(skin, -0.16);
    ctx.lineWidth = 2.2;
    for (const s of [-1, 1]) {
      // 팔자 주름
      ctx.beginPath();
      ctx.moveTo(LON(s * 9), LAT(-15));
      ctx.quadraticCurveTo(LON(s * 15), LAT(-24), LON(s * 13), LAT(-31));
      ctx.stroke();
      // 눈가
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(LON(s * 33), LAT(-1 + k * 2.6 - 2));
        ctx.lineTo(LON(s * 38), LAT(-2 + k * 3.6 - 3));
        ctx.stroke();
      }
    }
    // 이마
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      ctx.moveTo(LON(-14), LAT(24 + k * 4));
      ctx.quadraticCurveTo(LON(0), LAT(25.5 + k * 4), LON(14), LAT(24 + k * 4));
      ctx.stroke();
    }
  }
  if (eyeType === 'tired') {
    ctx.strokeStyle = 'rgba(110,80,110,0.35)';
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(LON(s * 21), eyeY + eyeH * 0.55, eyeW * 0.35, 0.3, Math.PI - 0.3);
      ctx.stroke();
    }
  }
  if (look.scar) {
    ctx.strokeStyle = shade(skin, -0.22);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(LON(24), LAT(10)); ctx.lineTo(LON(30), LAT(-8)); ctx.stroke();
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(LON(24 + k * 2.4), LAT(6 - k * 5)); ctx.lineTo(LON(29 + k * 2.4), LAT(5 - k * 5)); ctx.stroke(); }
  }

  // ── 입
  drawMouth(ctx, expr, !!st.talk, fem, skin, line);
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  ex: number, ey: number, w: number, h: number, side: number,
  o: { fem: boolean; old: boolean; eyeType: string; expr: Expression; blink: boolean; iris: string },
) {
  const line = '#22161a';
  const inner = ex - side * w / 2, outer = ex + side * w / 2;
  const tilt = o.eyeType === 'sharp' ? -h * 0.22 : o.eyeType === 'tired' || o.eyeType === 'gentle' ? h * 0.12 : 0;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const closed = o.blink || o.expr === 'happy' || (o.eyeType === 'gentle' && (o.expr === 'smile' || o.expr === 'neutral') && o.old);
  if (closed) {
    // 감은 눈 / 웃는 눈 (^)
    ctx.strokeStyle = line;
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (o.blink && o.expr !== 'happy') {
      ctx.moveTo(inner, ey + 2);
      ctx.quadraticCurveTo(ex, ey + h * 0.35, outer, ey + 2 + tilt);
    } else {
      ctx.moveTo(inner, ey + h * 0.15);
      ctx.quadraticCurveTo(ex, ey - h * 0.55, outer, ey + h * 0.15 + tilt);
    }
    ctx.stroke();
    if (o.fem) { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(outer, ey + tilt); ctx.lineTo(outer + side * 7, ey - 5 + tilt); ctx.stroke(); }
    return;
  }

  const wide = o.expr === 'panic' ? 1.35 : o.expr === 'nervous' ? 1.1 : 1;
  const hh = h * wide;
  const topY = ey - hh * 0.55;
  const botY = ey + hh * 0.45;
  const lowerLift = o.expr === 'smile' ? hh * 0.35 : o.expr === 'smug' ? hh * 0.15 : 0;

  // 눈 흰자 (아몬드)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(inner, ey);
  ctx.bezierCurveTo(inner + side * w * 0.2, topY, outer - side * w * 0.25, topY + tilt * 0.6, outer, ey + tilt);
  ctx.bezierCurveTo(outer - side * w * 0.2, botY - lowerLift + tilt * 0.5, inner + side * w * 0.25, botY - lowerLift, inner, ey);
  ctx.closePath();
  ctx.fillStyle = '#fbf5ea';
  ctx.fill();
  ctx.clip();
  // 홍채
  const ir = hh * (o.expr === 'panic' ? 0.42 : 0.62);
  const ix = ex + side * w * 0.02, iy = ey + hh * 0.02;
  const ig = ctx.createRadialGradient(ix, iy + ir * 0.4, ir * 0.1, ix, iy, ir);
  ig.addColorStop(0, shade(o.iris, 0.25));
  ig.addColorStop(0.7, o.iris);
  ig.addColorStop(1, shade(o.iris, -0.12));
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fill();
  ctx.fillStyle = '#120a0c';
  ctx.beginPath(); ctx.arc(ix, iy, ir * (o.expr === 'nervous' || o.expr === 'panic' ? 0.32 : 0.45), 0, 7); ctx.fill();
  // 윗눈꺼풀 그림자
  ctx.fillStyle = 'rgba(60,30,40,0.22)';
  ctx.fillRect(inner - w, topY - 2, w * 3, hh * 0.28);
  if (o.eyeType === 'tired' || o.expr === 'smug') {
    ctx.fillStyle = shade('#e8c3a6', -0.05);
    ctx.fillRect(inner - w, topY - 4, w * 3, hh * 0.38);
  }
  ctx.restore();
  // 하이라이트
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ix - side * ir * 0.35, iy - ir * 0.38, ir * 0.24, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + side * ir * 0.3, iy + ir * 0.35, ir * 0.11, 0, 7); ctx.fill();

  // 윗눈꺼풀 선 (굵은 먹선)
  ctx.strokeStyle = line;
  ctx.lineWidth = o.fem ? 6 : 5;
  ctx.beginPath();
  ctx.moveTo(inner - side * 2, ey + 2);
  ctx.bezierCurveTo(inner + side * w * 0.2, topY - 1, outer - side * w * 0.25, topY + tilt * 0.6 - 1, outer + side * 2, ey + tilt);
  ctx.stroke();
  if (o.fem) {
    // 속눈썹 꼬리
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(outer, ey + tilt - 1); ctx.lineTo(outer + side * 9, ey + tilt - 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(outer - side * 5, ey + tilt - hh * 0.25); ctx.lineTo(outer + side * 4, ey + tilt - hh * 0.5); ctx.stroke();
  }
  // 쌍꺼풀 선
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(70,40,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(inner + side * w * 0.25, topY - 5);
  ctx.quadraticCurveTo(ex, topY - 10, outer - side * w * 0.05, topY + tilt * 0.6 + 2);
  ctx.stroke();
  // 아랫선
  ctx.strokeStyle = 'rgba(60,30,30,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(outer - side * w * 0.1, ey + hh * 0.2 + tilt * 0.5 - lowerLift * 0.5);
  ctx.quadraticCurveTo(ex, botY + 1 - lowerLift, inner + side * w * 0.3, botY - 3 - lowerLift * 0.7);
  ctx.stroke();
}

function drawMouth(ctx: CanvasRenderingContext2D, expr: Expression, talk: boolean, fem: boolean, skin: string, line: string) {
  const mx = LON(0), my = LAT(-28);
  const mw = (fem ? 9 : 11) * D;
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(line, 0.1);
  ctx.lineWidth = 3.5;
  const lip = fem ? '#c96a6a' : shade(skin, -0.2);

  if (talk || expr === 'panic') {
    const oh = expr === 'panic' ? 16 : 11;
    ctx.fillStyle = '#6a2a2e';
    ctx.beginPath();
    if (expr === 'panic') {
      // 떨리는 입
      ctx.moveTo(mx - mw * 0.7, my);
      for (let i = 0; i <= 8; i++) ctx.lineTo(mx - mw * 0.7 + (i / 8) * mw * 1.4, my - (i % 2 ? 4 : 0));
      ctx.quadraticCurveTo(mx, my + oh * 1.6, mx - mw * 0.7, my);
    } else {
      ctx.ellipse(mx, my + 2, mw * 0.55, oh * 0.6, 0, 0, 7);
    }
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e07a7a';
    ctx.beginPath(); ctx.ellipse(mx, my + oh * 0.55, mw * 0.3, 3.5, 0, 0, 7); ctx.fill();
    return;
  }
  ctx.beginPath();
  switch (expr) {
    case 'smile':
    case 'happy':
      ctx.moveTo(mx - mw, my - 6);
      ctx.quadraticCurveTo(mx, my + 14, mx + mw, my - 6);
      break;
    case 'sad':
      ctx.moveTo(mx - mw * 0.7, my + 6);
      ctx.quadraticCurveTo(mx, my - 6, mx + mw * 0.7, my + 6);
      break;
    case 'nervous':
      ctx.moveTo(mx - mw * 0.7, my);
      ctx.bezierCurveTo(mx - mw * 0.3, my - 6, mx + mw * 0.1, my + 6, mx + mw * 0.7, my - 1);
      break;
    case 'smug':
      ctx.moveTo(mx - mw * 0.6, my + 2);
      ctx.quadraticCurveTo(mx + mw * 0.2, my + 4, mx + mw * 0.9, my - 7);
      break;
    case 'angry':
      ctx.moveTo(mx - mw * 0.7, my + 3);
      ctx.lineTo(mx + mw * 0.7, my + 3);
      break;
    default:
      ctx.moveTo(mx - mw * 0.6, my);
      ctx.quadraticCurveTo(mx, my + 5, mx + mw * 0.6, my);
  }
  ctx.stroke();
  // 아랫입술 음영
  ctx.strokeStyle = lip;
  ctx.globalAlpha = fem ? 0.7 : 0.35;
  ctx.lineWidth = fem ? 6 : 4;
  ctx.beginPath();
  ctx.moveTo(mx - mw * 0.35, my + 8);
  ctx.quadraticCurveTo(mx, my + 13, mx + mw * 0.35, my + 8);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** 도깨비 / 유령 / 강아지용 귀여운 얼굴 */
function paintCute(ctx: CanvasRenderingContext2D, look: FaceSpec['look'], st: FaceState, kind: 'ghost' | 'dog' | 'dokkaebi') {
  const big = kind === 'dog' ? 9 : 11;
  const ey = LAT(kind === 'ghost' ? 4 : 0);
  for (const s of [-1, 1]) {
    const ex = LON(s * (kind === 'ghost' ? 17 : 20));
    if (st.blink || st.expr === 'happy') {
      ctx.strokeStyle = '#2a1c24'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(ex, ey + 8, big * 2, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      continue;
    }
    ctx.fillStyle = '#231820';
    ctx.beginPath(); ctx.ellipse(ex, ey, big * 2.1, big * 2.7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ex - 7, ey - 10, big * 0.95, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(ex + 7, ey + 9, big * 0.45, 0, 7); ctx.fill();
  }
  // 볼
  for (const s of [-1, 1]) {
    const bx = LON(s * 30), by = LAT(-12);
    const rg = ctx.createRadialGradient(bx, by, 2, bx, by, 30);
    rg.addColorStop(0, 'rgba(255,120,150,0.6)');
    rg.addColorStop(1, 'rgba(255,120,150,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(bx - 34, by - 34, 68, 68);
  }
  // 입
  const my = LAT(kind === 'dog' ? -22 : -14);
  ctx.strokeStyle = '#2a1c24'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  if (kind === 'dog') {
    ctx.beginPath(); ctx.arc(LON(-5), my, 14, 0.1, Math.PI - 0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(LON(5), my, 14, 0.3, Math.PI - 0.1); ctx.stroke();
    ctx.fillStyle = '#e8737f';
    ctx.beginPath(); ctx.ellipse(LON(0), my + 20, 9, 12, 0, 0, 7); ctx.fill();
    return;
  }
  if (st.talk || st.expr === 'smile' || st.expr === 'happy') {
    ctx.fillStyle = '#7a2a3a';
    ctx.beginPath(); ctx.arc(LON(0), my, 16, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#f08a9a';
    ctx.beginPath(); ctx.arc(LON(0), my + 9, 8, 0, Math.PI); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(LON(0), my - 4, 12, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  if (kind === 'dokkaebi') {
    // 송곳니
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(LON(-8), my); ctx.lineTo(LON(-5), my + 9); ctx.lineTo(LON(-2), my); ctx.fill();
  }
}

/** 의심도 → 표정 */
export function exprForSuspicion(s: number, base: Expression): Expression {
  if (s >= 70) return 'panic';
  if (s >= 40) return 'nervous';
  return base;
}
