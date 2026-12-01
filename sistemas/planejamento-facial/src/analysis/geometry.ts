import type { Pt } from '../types';

export const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a: Pt, b: Pt): Pt => ({ x: a.x + b.x, y: a.y + b.y });
export const mul = (a: Pt, k: number): Pt => ({ x: a.x * k, y: a.y * k });
export const dot = (a: Pt, b: Pt) => a.x * b.x + a.y * b.y;
export const cross = (a: Pt, b: Pt) => a.x * b.y - a.y * b.x;
export const len = (a: Pt) => Math.hypot(a.x, a.y);
export const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);
export const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
export const lerp = (a: Pt, b: Pt, t: number): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
export const deg = (rad: number) => (rad * 180) / Math.PI;

/** Ângulo no vértice b (graus, 0–180) formado por a-b-c. */
export function angleAt(a: Pt, b: Pt, c: Pt): number {
  const u = sub(a, b);
  const v = sub(c, b);
  const cos = dot(u, v) / (len(u) * len(v) || 1);
  return deg(Math.acos(Math.max(-1, Math.min(1, cos))));
}

/** Ângulo (graus, 0–180) entre dois vetores. */
export function angleVec(u: Pt, v: Pt): number {
  const cos = dot(u, v) / (len(u) * len(v) || 1);
  return deg(Math.acos(Math.max(-1, Math.min(1, cos))));
}

/** Ângulo (graus, 0–90) entre duas retas dadas por direções. */
export function angleBetween(u: Pt, v: Pt): number {
  const cos = Math.abs(dot(u, v)) / (len(u) * len(v) || 1);
  return deg(Math.acos(Math.max(-1, Math.min(1, cos))));
}

/** Distância com sinal de p à reta a→b (positiva à esquerda da direção a→b, no sistema da tela). */
export function signedDistToLine(p: Pt, a: Pt, b: Pt): number {
  const d = sub(b, a);
  return cross(d, sub(p, a)) / (len(d) || 1);
}

/** Reflete p na reta a→b. */
export function reflect(p: Pt, a: Pt, b: Pt): Pt {
  const d = sub(b, a);
  const l2 = dot(d, d) || 1;
  const t = dot(sub(p, a), d) / l2;
  const foot = add(a, mul(d, t));
  return sub(mul(foot, 2), p);
}

/**
 * Referencial do rosto: origem no ponto médio das pupilas, eixo X ao longo da linha
 * bipupilar (do lado direito do paciente — esquerda da foto — para o esquerdo), eixo Y para baixo.
 * Assim, medidas "horizontais" e "verticais" não são enganadas pela cabeça inclinada.
 */
export class FaceFrame {
  readonly o: Pt;
  readonly ex: Pt;
  readonly ey: Pt;
  constructor(pupilR: Pt, pupilL: Pt) {
    this.o = mid(pupilR, pupilL);
    const d = sub(pupilL, pupilR);
    const l = len(d) || 1;
    this.ex = { x: d.x / l, y: d.y / l };
    this.ey = { x: -this.ex.y, y: this.ex.x };
  }
  to(p: Pt): Pt {
    const v = sub(p, this.o);
    return { x: dot(v, this.ex), y: dot(v, this.ey) };
  }
  from(q: Pt): Pt {
    return add(this.o, add(mul(this.ex, q.x), mul(this.ey, q.y)));
  }
  /** inclinação da linha bipupilar em relação à horizontal da foto (graus, + = lado esquerdo do paciente mais baixo) */
  get roll(): number {
    return deg(Math.atan2(this.ex.y, this.ex.x));
  }
}

export function polygonArea(pts: Pt[]): number {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    s += a.x * b.y - b.x * a.y;
  }
  return Math.abs(s) / 2;
}

export function pointInPolygon(p: Pt, poly: Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Transformação de similaridade que leva (a1, b1) em (a2, b2). Retorna matriz [a, b, c, d, e, f] (DOMMatrix 2D). */
export function similarity(a1: Pt, b1: Pt, a2: Pt, b2: Pt): [number, number, number, number, number, number] {
  const v1 = sub(b1, a1);
  const v2 = sub(b2, a2);
  const s = len(v2) / (len(v1) || 1);
  const ang = Math.atan2(v2.y, v2.x) - Math.atan2(v1.y, v1.x);
  const cos = Math.cos(ang) * s;
  const sin = Math.sin(ang) * s;
  // p' = R·s·(p − a1) + a2
  const e = a2.x - (cos * a1.x - sin * a1.y);
  const f = a2.y - (sin * a1.x + cos * a1.y);
  return [cos, sin, -sin, cos, e, f];
}
