// Simulação por deformação ("liquify"): um campo de deslocamento numa grade.
// Mapeamento inverso: o pixel de saída p mostra a origem p + D(p). Puro, sem DOM (testável).
import type { Pt } from '../types';
import type { Img } from '../analysis/skin';

export interface Field {
  gw: number;
  gh: number;
  step: number;
  d: Float32Array; // (dx, dy) por nó, em px da imagem
}

export type Tool = 'push' | 'grow' | 'shrink' | 'restore';

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function createField(w: number, h: number, maxNodes = 640): Field {
  const step = Math.max(1, Math.ceil(Math.max(w, h) / maxNodes));
  const gw = Math.ceil(w / step) + 1;
  const gh = Math.ceil(h / step) + 1;
  return { gw, gh, step, d: new Float32Array(gw * gh * 2) };
}

function sampleArr(d: Float32Array, gw: number, gh: number, step: number, x: number, y: number, out: Pt): void {
  let fx = x / step;
  let fy = y / step;
  if (fx < 0) fx = 0;
  if (fy < 0) fy = 0;
  if (fx > gw - 1.001) fx = gw - 1.001;
  if (fy > gh - 1.001) fy = gh - 1.001;
  const i = fx | 0;
  const j = fy | 0;
  const tx = fx - i;
  const ty = fy - j;
  const a = (j * gw + i) * 2;
  const b = a + 2;
  const c = a + gw * 2;
  const e = c + 2;
  const w00 = (1 - tx) * (1 - ty);
  const w10 = tx * (1 - ty);
  const w01 = (1 - tx) * ty;
  const w11 = tx * ty;
  out.x = d[a] * w00 + d[b] * w10 + d[c] * w01 + d[e] * w11;
  out.y = d[a + 1] * w00 + d[b + 1] * w10 + d[c + 1] * w01 + d[e + 1] * w11;
}

export function sampleField(f: Field, x: number, y: number): Pt {
  const o = { x: 0, y: 0 };
  sampleArr(f.d, f.gw, f.gh, f.step, x, y, o);
  return o;
}

const falloff = (t: number) => {
  const u = 1 - t * t;
  return u * u;
};

/**
 * Aplica um toque do pincel. `delta` é o movimento do pincel (só para "push").
 * Retorna o retângulo da imagem que precisa ser redesenhado.
 */
export function applyBrush(f: Field, tool: Tool, c: Pt, radius: number, strength: number, delta: Pt = { x: 0, y: 0 }): Rect {
  const old = f.d.slice();
  const { gw, gh, step } = f;
  const i0 = Math.max(0, Math.floor((c.x - radius) / step));
  const i1 = Math.min(gw - 1, Math.ceil((c.x + radius) / step));
  const j0 = Math.max(0, Math.floor((c.y - radius) / step));
  const j1 = Math.min(gh - 1, Math.ceil((c.y + radius) / step));
  const s = { x: 0, y: 0 };
  const k = Math.max(0, Math.min(1, strength));
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const px = i * step;
      const py = j * step;
      const t = Math.hypot(px - c.x, py - c.y) / radius;
      if (t >= 1) continue;
      const w = falloff(t) * k;
      const n = (j * gw + i) * 2;
      if (tool === 'push') {
        const qx = px - w * delta.x;
        const qy = py - w * delta.y;
        sampleArr(old, gw, gh, step, qx, qy, s);
        f.d[n] = qx - px + s.x;
        f.d[n + 1] = qy - py + s.y;
      } else if (tool === 'grow' || tool === 'shrink') {
        const factor = tool === 'grow' ? 1 - w * 0.06 : 1 + w * 0.06;
        const qx = c.x + (px - c.x) * factor;
        const qy = c.y + (py - c.y) * factor;
        sampleArr(old, gw, gh, step, qx, qy, s);
        f.d[n] = qx - px + s.x;
        f.d[n + 1] = qy - py + s.y;
      } else {
        f.d[n] = old[n] * (1 - w * 0.35);
        f.d[n + 1] = old[n + 1] * (1 - w * 0.35);
      }
    }
  }
  const pad = radius + Math.hypot(delta.x, delta.y) + step * 2;
  return { x0: c.x - pad, y0: c.y - pad, x1: c.x + pad, y1: c.y + pad };
}

/** Desenha a imagem deformada (só o retângulo pedido) em `out` (RGBA do tamanho de src). */
export function renderWarp(src: Img, f: Field, out: Uint8ClampedArray, rect?: Rect): void {
  const { width: w, height: h, data } = src;
  const x0 = Math.max(0, Math.floor(rect?.x0 ?? 0));
  const y0 = Math.max(0, Math.floor(rect?.y0 ?? 0));
  const x1 = Math.min(w, Math.ceil(rect?.x1 ?? w));
  const y1 = Math.min(h, Math.ceil(rect?.y1 ?? h));
  const s = { x: 0, y: 0 };
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      sampleArr(f.d, f.gw, f.gh, f.step, x, y, s);
      let sx = x + s.x;
      let sy = y + s.y;
      if (sx < 0) sx = 0;
      if (sy < 0) sy = 0;
      if (sx > w - 1.001) sx = w - 1.001;
      if (sy > h - 1.001) sy = h - 1.001;
      const ix = sx | 0;
      const iy = sy | 0;
      const tx = sx - ix;
      const ty = sy - iy;
      const a = (iy * w + ix) * 4;
      const b = a + 4;
      const c = a + w * 4;
      const e = c + 4;
      const o = (y * w + x) * 4;
      for (let ch = 0; ch < 4; ch++) {
        out[o + ch] =
          (data[a + ch] * (1 - tx) + data[b + ch] * tx) * (1 - ty) + (data[c + ch] * (1 - tx) + data[e + ch] * tx) * ty;
      }
    }
  }
}

export function fieldIsEmpty(f: Field): boolean {
  for (let i = 0; i < f.d.length; i++) if (Math.abs(f.d[i]) > 0.01) return false;
  return true;
}
