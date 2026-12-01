import { describe, expect, it } from 'vitest';
import { applyBrush, createField, fieldIsEmpty, renderWarp, sampleField } from '../src/sim/liquify';
import { analyzeSkin, blur } from '../src/analysis/skin';
import { teethMask, whiten } from '../src/sim/whiten';

function img(w: number, h: number, f: (x: number, y: number) => [number, number, number]) {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [r, g, b] = f(x, y);
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  return { data, width: w, height: h };
}

describe('deformação (liquify)', () => {
  const src = img(120, 100, (x) => [x * 2, 100, 50]); // gradiente horizontal
  it('campo vazio não altera a imagem', () => {
    const f = createField(120, 100);
    expect(fieldIsEmpty(f)).toBe(true);
    const out = new Uint8ClampedArray(src.data.length);
    renderWarp(src, f, out);
    expect(Array.from(out)).toEqual(Array.from(src.data));
  });
  it('empurrar para a direita traz o conteúdo da esquerda', () => {
    const f = createField(120, 100);
    applyBrush(f, 'push', { x: 60, y: 50 }, 30, 1, { x: 10, y: 0 });
    const d = sampleField(f, 60, 50);
    expect(d.x).toBeCloseTo(-10, 0);
    const out = new Uint8ClampedArray(src.data.length);
    renderWarp(src, f, out);
    const i = (50 * 120 + 60) * 4;
    expect(out[i]).toBeLessThan(src.data[i]); // pixel agora vem de x≈50 (mais escuro no gradiente)
    // fora do pincel nada muda
    const j = (5 * 120 + 5) * 4;
    expect(out[j]).toBe(src.data[j]);
  });
  it('aumentar amplia em volta do centro e restaurar desfaz', () => {
    const f = createField(120, 100);
    applyBrush(f, 'grow', { x: 60, y: 50 }, 30, 1);
    const right = sampleField(f, 70, 50);
    expect(right.x).toBeLessThan(0); // lê de mais perto do centro = amplia
    for (let i = 0; i < 40; i++) applyBrush(f, 'restore', { x: 60, y: 50 }, 40, 1);
    expect(Math.abs(sampleField(f, 70, 50).x)).toBeLessThan(0.01);
  });
});

describe('pele', () => {
  const W = 200;
  const H = 240;
  const mask = new Uint8Array(W * H).fill(1);
  it('pele uniforme dá índices baixos', () => {
    const s = analyzeSkin(img(W, H, () => [215, 170, 150]), mask).scores;
    expect(s.manchas).toBeLessThan(0.5);
    expect(s.rugas).toBeLessThan(0.5);
    expect(s.poros).toBeLessThan(0.5);
  });
  it('mancha escura acastanhada aumenta o índice de manchas', () => {
    const base = analyzeSkin(img(W, H, () => [215, 170, 150]), mask).scores.manchas;
    const spots = img(W, H, (x, y) => ((x % 50) - 25) ** 2 + ((y % 60) - 30) ** 2 < 60 ? [160, 110, 80] : [215, 170, 150]);
    const r = analyzeSkin(spots, mask);
    expect(r.scores.manchas).toBeGreaterThan(base + 0.5);
    expect(r.maps.maps.manchas[(30 * W + 25)]).toBeGreaterThan(0.3);
  });
  it('área avermelhada aumenta vermelhidão', () => {
    const red = img(W, H, (x) => (x > 140 ? [230, 140, 140] : [215, 170, 150]));
    expect(analyzeSkin(red, mask).scores.vermelhidao).toBeGreaterThan(0.5);
  });
  it('desfoque preserva a média', () => {
    const v = new Float32Array(100).map((_, i) => (i % 7) * 3);
    const b = blur(v, 10, 10, 2);
    const mean = (a: Float32Array) => a.reduce((s, x) => s + x, 0) / a.length;
    expect(mean(b)).toBeCloseTo(mean(v), 0);
  });
});

describe('clareamento', () => {
  it('clareia só os dentes dentro da boca', () => {
    // "boca": retângulo 40..160 x 40..80; dentes amarelados claros no meio, gengiva vermelha em cima
    const im = img(200, 120, (x, y) => {
      if (x > 40 && x < 160 && y > 40 && y < 80) return y < 50 ? [200, 90, 100] : [225, 205, 160];
      return [190, 140, 120];
    });
    const mouth = [{ x: 40, y: 40 }, { x: 160, y: 40 }, { x: 160, y: 80 }, { x: 40, y: 80 }];
    const m = teethMask(im, mouth);
    expect(m[(65 * 200 + 100)]).toBeGreaterThan(0.5);
    expect(m[(10 * 200 + 10)]).toBe(0);
    const out = whiten(im, m, 1);
    const i = (65 * 200 + 100) * 4;
    // menos amarelo (b sobe em relação a r) e mais claro
    expect(out[i + 2] - out[i]).toBeGreaterThan(im.data[i + 2] - im.data[i]);
    expect(out[i + 1]).toBeGreaterThan(im.data[i + 1]);
    const j = (10 * 200 + 10) * 4;
    expect(out[j]).toBe(im.data[j]);
  });
});
