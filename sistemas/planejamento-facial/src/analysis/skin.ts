// Análise de pele por foto comum. É INDICATIVA: depende de luz, câmera e distância.
// Serve para mostrar onde estão manchas/vermelhidão/textura e acompanhar a evolução
// do mesmo paciente com a mesma luz — não é exame nem diagnóstico.
import type { SkinScores } from '../types';

export const SKIN_VERSION = 1;

export type SkinKey = 'manchas' | 'vermelhidao' | 'textura' | 'poros' | 'rugas';

export const SKIN_LABEL: Record<SkinKey, string> = {
  manchas: 'Manchas',
  vermelhidao: 'Vermelhidão',
  textura: 'Textura',
  poros: 'Poros',
  rugas: 'Linhas e rugas',
};

export const SKIN_COLOR: Record<SkinKey, [number, number, number]> = {
  manchas: [255, 120, 30],
  vermelhidao: [255, 40, 70],
  textura: [80, 200, 255],
  poros: [255, 220, 60],
  rugas: [120, 255, 170],
};

export interface Img {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface SkinMaps {
  w: number;
  h: number;
  mask: Uint8Array;
  maps: Record<SkinKey, Float32Array>;
}

// ---------- utilidades ----------
function boxBlur1(src: Float32Array, dst: Float32Array, w: number, h: number, r: number, horiz: boolean) {
  const n = horiz ? w : h;
  const m = horiz ? h : w;
  const k = 1 / (2 * r + 1);
  for (let j = 0; j < m; j++) {
    const idx = (i: number) => (horiz ? j * w + i : i * w + j);
    let acc = 0;
    for (let i = -r; i <= r; i++) acc += src[idx(Math.min(n - 1, Math.max(0, i)))];
    for (let i = 0; i < n; i++) {
      dst[idx(i)] = acc * k;
      const add = Math.min(n - 1, i + r + 1);
      const rem = Math.max(0, i - r);
      acc += src[idx(add)] - src[idx(rem)];
    }
  }
}

/** Desfoque ~gaussiano (3 passadas de caixa). */
export function blur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src.slice();
  const a = src.slice();
  const b = new Float32Array(src.length);
  for (let p = 0; p < 3; p++) {
    boxBlur1(a, b, w, h, r, true);
    boxBlur1(b, a, w, h, r, false);
  }
  return a;
}

/** Desfoque normalizado pela máscara (não "puxa" cor do fundo nas bordas do rosto). */
function maskedBlur(v: Float32Array, m: Float32Array, w: number, h: number, r: number): Float32Array {
  const vm = new Float32Array(v.length);
  for (let i = 0; i < v.length; i++) vm[i] = v[i] * m[i];
  const bv = blur(vm, w, h, r);
  const bm = blur(m, w, h, r);
  for (let i = 0; i < v.length; i++) bv[i] = bm[i] > 1e-3 ? bv[i] / bm[i] : 0;
  return bv;
}

function srgbToLin(c: number) {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
const LIN = new Float32Array(256).map((_, i) => srgbToLin(i));
const fLab = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);

export function toLab(img: Img) {
  const n = img.width * img.height;
  const L = new Float32Array(n);
  const A = new Float32Array(n);
  const B = new Float32Array(n);
  const d = img.data;
  for (let i = 0; i < n; i++) {
    const r = LIN[d[i * 4]];
    const g = LIN[d[i * 4 + 1]];
    const b = LIN[d[i * 4 + 2]];
    const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
    const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
    const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
    const fx = fLab(x);
    const fy = fLab(y);
    const fz = fLab(z);
    L[i] = 116 * fy - 16;
    A[i] = 500 * (fx - fy);
    B[i] = 200 * (fy - fz);
  }
  return { L, A, B };
}

function median(v: Float32Array, mask: Uint8Array): number {
  const vals: number[] = [];
  for (let i = 0; i < v.length; i += 3) if (mask[i]) vals.push(v[i]);
  if (!vals.length) return 0;
  vals.sort((a, b) => a - b);
  return vals[vals.length >> 1];
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/**
 * Espera a imagem já recortada no rosto e redimensionada para ~400 px de largura de rosto,
 * e a máscara de pele (1 = pele analisada).
 */
export function analyzeSkin(img: Img, mask: Uint8Array): { scores: SkinScores; maps: SkinMaps } {
  const { width: w, height: h } = img;
  const n = w * h;
  const { L, A, B } = toLab(img);
  const mf = new Float32Array(n);
  let area = 0;
  for (let i = 0; i < n; i++) {
    mf[i] = mask[i] ? 1 : 0;
    area += mf[i];
  }
  area = Math.max(area, 1);
  const medA = median(A, mask);
  const medB = median(B, mask);

  const Lbg = maskedBlur(L, mf, w, h, 14);
  const L1 = maskedBlur(L, mf, w, h, 1);
  const L2 = maskedBlur(L, mf, w, h, 2);
  const L4 = maskedBlur(L, mf, w, h, 4);

  const manchas = new Float32Array(n);
  const vermelhidao = new Float32Array(n);
  const textura = new Float32Array(n);
  const poros = new Float32Array(n);
  const rugas = new Float32Array(n);

  // Hessiana de L2 para detectar linhas escuras (vales)
  const at = (x: number, y: number) => L2[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
  const s = 2;

  let sM = 0,
    sV = 0,
    sT = 0,
    sP = 0,
    sR = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      // manchas: mais escuro que a pele ao redor e acastanhado
      const dark = Lbg[i] - L4[i];
      const brown = B[i] - medB > -3 ? 1 : 0.4;
      const notRed = A[i] - medA > 7 ? 0.4 : 1;
      manchas[i] = clamp01((dark - 2.5) / 7) * brown * notRed;
      // vermelhidão: componente a* acima do tom médio da pele
      vermelhidao[i] = clamp01((A[i] - medA - 2.5) / 9);
      // textura: energia de alta frequência
      const hp = Math.abs(L[i] - L2[i]);
      textura[i] = clamp01((hp - 1.2) / 5);
      // poros: pontinhos escuros (diferença de gaussianas)
      const dog = L4[i] - L1[i];
      poros[i] = clamp01((dog - 1.6) / 4);
      // rugas: vale alongado (autovalor dominante positivo da Hessiana)
      const lxx = at(x + s, y) + at(x - s, y) - 2 * at(x, y);
      const lyy = at(x, y + s) + at(x, y - s) - 2 * at(x, y);
      const lxy = (at(x + s, y + s) + at(x - s, y - s) - at(x + s, y - s) - at(x - s, y + s)) / 4;
      const tr = (lxx + lyy) / 2;
      const det = Math.sqrt(((lxx - lyy) / 2) ** 2 + lxy * lxy);
      const l1 = tr + det;
      const l2 = tr - det;
      const lineness = l1 > 0 ? l1 - Math.max(0, Math.abs(l2)) * 1.2 : 0;
      rugas[i] = clamp01((lineness - 1.4) / 4);
      sM += manchas[i];
      sV += vermelhidao[i];
      sT += textura[i];
      sP += poros[i];
      sR += rugas[i];
    }
  }
  const idx = (sum: number, k: number) => Math.min(10, Math.round((sum / area) * k * 10) / 10);
  const scores: SkinScores = {
    manchas: idx(sM, 60),
    vermelhidao: idx(sV, 40),
    textura: idx(sT, 45),
    poros: idx(sP, 70),
    rugas: idx(sR, 80),
    geral: 0,
    version: SKIN_VERSION,
  };
  scores.geral = Math.round(((scores.manchas + scores.vermelhidao + scores.textura + scores.poros + scores.rugas) / 5) * 10) / 10;
  return { scores, maps: { w, h, mask, maps: { manchas, vermelhidao, textura, poros, rugas } } };
}

/** Desenha o mapa escolhido como RGBA (para pôr sobre a foto). */
export function renderMap(m: SkinMaps, key: SkinKey | 'todos', base?: Img): Uint8ClampedArray {
  const out = new Uint8ClampedArray(m.w * m.h * 4);
  const keys: SkinKey[] = key === 'todos' ? ['manchas', 'vermelhidao', 'rugas'] : [key];
  for (let i = 0; i < m.w * m.h; i++) {
    if (!m.mask[i]) continue;
    let r = 0,
      g = 0,
      b = 0,
      a = 0;
    if (base) {
      // pele em cinza claro, como no mapa do equipamento
      const lum = 0.3 * base.data[i * 4] + 0.59 * base.data[i * 4 + 1] + 0.11 * base.data[i * 4 + 2];
      r = g = b = 120 + lum * 0.5;
      a = 255;
    }
    for (const k of keys) {
      const v = m.maps[k][i];
      if (v <= 0.05) continue;
      const [cr, cg, cb] = SKIN_COLOR[k];
      const t = Math.min(1, v * 1.3);
      if (base) {
        r = r * (1 - t) + cr * t;
        g = g * (1 - t) + cg * t;
        b = b * (1 - t) + cb * t;
      } else {
        r = cr;
        g = cg;
        b = cb;
        a = Math.max(a, t * 235);
      }
    }
    out[i * 4] = r;
    out[i * 4 + 1] = g;
    out[i * 4 + 2] = b;
    out[i * 4 + 3] = a;
  }
  return out;
}
