// Clareamento dental simulado: acha os dentes dentro da boca (claros e pouco saturados)
// e clareia/tira o amarelo só ali, com borda suave.
import type { Pt } from '../types';
import type { Img } from '../analysis/skin';
import { blur } from '../analysis/skin';
import { pointInPolygon } from '../analysis/geometry';

export function teethMask(img: Img, mouth: Pt[]): Float32Array {
  const { width: w, height: h, data } = img;
  const m = new Float32Array(w * h);
  if (mouth.length < 3) return m;
  const xs = mouth.map((p) => p.x);
  const ys = mouth.map((p) => p.y);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const x1 = Math.min(w - 1, Math.ceil(Math.max(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const y1 = Math.min(h - 1, Math.ceil(Math.max(...ys)));
  // brilho médio dentro da boca para um limiar adaptativo
  let sum = 0;
  let cnt = 0;
  const inside = new Uint8Array(w * h);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++)
      if (pointInPolygon({ x: x + 0.5, y: y + 0.5 }, mouth)) {
        const i = y * w + x;
        inside[i] = 1;
        sum += (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
        cnt++;
      }
  if (!cnt) return m;
  const mean = sum / cnt;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const i = y * w + x;
      if (!inside[i]) continue;
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      const lum = (r + g + b) / 3;
      const sat = (Math.max(r, g, b) - Math.min(r, g, b)) / (Math.max(r, g, b) || 1);
      const bright = Math.max(0, Math.min(1, (lum - mean * 0.95) / 40));
      const pale = Math.max(0, Math.min(1, (0.55 - sat) / 0.25));
      // gengiva e lábio são avermelhados: r bem acima de g
      const notGum = r - g > 55 ? 0 : 1;
      m[i] = bright * pale * notGum;
    }
  return blur(m, w, h, 1);
}

/** Retorna uma cópia de img com os dentes clareados (amount 0..1). */
export function whiten(img: Img, mask: Float32Array, amount: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(img.data);
  if (amount <= 0) return out;
  const d = img.data;
  for (let i = 0; i < mask.length; i++) {
    const k = mask[i] * amount;
    if (k < 0.01) continue;
    const r = d[i * 4];
    const g = d[i * 4 + 1];
    const b = d[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    // tira o amarelo (aproxima do cinza neutro), depois sobe o brilho com teto suave
    const nr = r + (lum - r) * 0.75 * k;
    const ng = g + (lum - g) * 0.75 * k;
    const nb = b + (lum - b) * 0.75 * k + 6 * k;
    const lift = (255 - lum) * 0.45 * k;
    out[i * 4] = nr + lift;
    out[i * 4 + 1] = ng + lift;
    out[i * 4 + 2] = nb + lift;
  }
  return out;
}
