import { describe, expect, it } from 'vitest';
import { FaceFrame, angleAt, reflect, similarity } from '../src/analysis/geometry';
import { profileAnalysis } from '../src/analysis/profile';
import { frontalAnalysis, type FrontalKP } from '../src/analysis/facial';
import { defaultSmilePoints, smileAnalysis, smileFrame } from '../src/analysis/smile';
import { packsFor, summarize } from '../src/plan/summary';
import type { Mark, Product, Pt } from '../src/types';

const P = (x: number, y: number): Pt => ({ x, y });

describe('geometria', () => {
  it('ângulo no vértice', () => {
    expect(angleAt(P(1, 0), P(0, 0), P(0, 1))).toBeCloseTo(90, 5);
    expect(angleAt(P(1, 0), P(0, 0), P(-1, 0))).toBeCloseTo(180, 5);
  });
  it('referencial do rosto compensa cabeça inclinada', () => {
    const F = new FaceFrame(P(0, 0), P(10, 10)); // inclinada 45°
    const q = F.to(P(10, 10));
    expect(q.x).toBeCloseTo(Math.hypot(5, 5), 5);
    expect(q.y).toBeCloseTo(0, 5);
    const back = F.from(F.to(P(3, 7)));
    expect(back.x).toBeCloseTo(3, 5);
    expect(back.y).toBeCloseTo(7, 5);
    expect(F.roll).toBeCloseTo(45, 5);
  });
  it('similaridade leva um par de pontos no outro', () => {
    const [a, b, c, d, e, f] = similarity(P(0, 0), P(1, 0), P(10, 10), P(10, 12));
    const t = (p: Pt) => P(a * p.x + c * p.y + e, b * p.x + d * p.y + f);
    expect(t(P(0, 0))).toEqual({ x: 10, y: 10 });
    expect(t(P(1, 0)).x).toBeCloseTo(10, 6);
    expect(t(P(1, 0)).y).toBeCloseTo(12, 6);
  });
  it('reflexão na linha média', () => {
    const r = reflect(P(3, 5), P(0, 0), P(0, 10));
    expect(r.x).toBeCloseTo(-3, 6);
    expect(r.y).toBeCloseTo(5, 6);
  });
});

/** perfil sintético olhando para a direita; espelha para testar o outro lado */
function profile(mirror = false): Record<string, Pt> {
  const pts: Record<string, Pt> = {
    G: P(600, 300),
    N: P(590, 360),
    Prn: P(710, 500),
    Ac: P(620, 520),
    Sn: P(630, 560),
    Ls: P(645, 620),
    Li: P(640, 690),
    Pg: P(625, 780),
    Me: P(575, 830),
    C: P(420, 860),
  };
  // columela formando 100° com Sn–Ls
  const v = { x: pts.Ls.x - pts.Sn.x, y: pts.Ls.y - pts.Sn.y };
  const a = (100 * Math.PI) / 180;
  const rot = { x: v.x * Math.cos(-a) - v.y * Math.sin(-a), y: v.x * Math.sin(-a) + v.y * Math.cos(-a) };
  pts.Cm = P(pts.Sn.x + rot.x * 0.6, pts.Sn.y + rot.y * 0.6);
  if (mirror) for (const k of Object.keys(pts)) pts[k] = P(1000 - pts[k].x, pts[k].y);
  return pts;
}

describe('perfil', () => {
  it('ângulo nasolabial e linha E nos dois lados', () => {
    for (const mirror of [false, true]) {
      const r = profileAnalysis(profile(mirror), { mmPerPx: 0.1, source: 'manual' });
      expect(r.facingRight).toBe(!mirror);
      const nl = r.measures.find((m) => m.id === 'nasolabial')!;
      expect(nl.num).toBeCloseTo(100, 0);
      // lábios atrás da linha Prn–Pg' → negativo
      const e = r.measures.find((m) => m.id === 'linha-e')!;
      expect(e.value).toMatch(/^-/);
      expect(e.num!).toBeLessThan(0);
    }
  });
  it('lábio projetado à frente da linha E fica positivo', () => {
    const p = profile();
    p.Li = P(740, 690);
    const e = profileAnalysis(p, { mmPerPx: 0.1, source: 'manual' }).measures.find((m) => m.id === 'linha-e')!;
    expect(e.num!).toBeGreaterThan(0);
    expect(e.status).toBe('atencao');
  });
});

function idealFace(): FrontalKP {
  // rosto simétrico com terços iguais (y: 100, 300, 500, 700) e quintos iguais (x: 0..500)
  const s = (x: number, y: number) => P(x, y);
  return {
    tri: s(250, 100),
    gla: s(250, 300),
    na: s(250, 330),
    sn: s(250, 500),
    ls: s(250, 545),
    sto: s(250, 567),
    li: s(250, 602),
    me: s(250, 700),
    pupilR: s(150, 350),
    pupilL: s(350, 350),
    exR: s(100, 352),
    enR: s(200, 352),
    enL: s(300, 352),
    exL: s(400, 352),
    alarR: s(200, 490),
    alarL: s(300, 490),
    chR: s(160, 567),
    chL: s(340, 567),
    zyR: s(0, 420),
    zyL: s(500, 420),
    goR: s(70, 620),
    goL: s(430, 620),
    browR: s(150, 300),
    browL: s(350, 300),
    browTailR: s(90, 310),
    browTailL: s(410, 310),
    tip: s(250, 470),
    limbR: s(165, 350),
    limbL: s(335, 350),
  };
}

describe('análise frontal', () => {
  it('rosto ideal: terços, quintos e simetria dentro da referência', () => {
    const r = frontalAnalysis(idealFace(), { mmPerPx: 0.25, source: 'iris' });
    const get = (id: string) => r.measures.find((m) => m.id === id)!;
    expect(get('tercos').value).toBe('33% · 33% · 33%');
    expect(get('tercos').status).toBe('ok');
    expect(get('quintos').status).toBe('ok');
    expect(get('simetria').num).toBeCloseTo(1, 5);
    expect(get('nariz-base').status).toBe('ok');
    expect(get('terco-inferior').status).toBe('ok');
    expect(get('labios').num).toBeCloseTo(35 / 22, 2);
    for (const m of r.measures) expect(m.value).not.toMatch(/NaN|Infinity/);
  });
  it('mento desviado e terço inferior longo aparecem', () => {
    const f = idealFace();
    f.me = P(275, 800);
    const r = frontalAnalysis(f, { mmPerPx: 0.25, source: 'iris' });
    expect(r.measures.find((m) => m.id === 'tercos')!.status).toBe('atencao');
    expect(r.measures.find((m) => m.id === 'desvios')!.value).toContain('(E)');
  });
});

describe('sorriso', () => {
  it('pontos padrão geram medidas válidas (sem malha)', () => {
    const pts = defaultSmilePoints(1200, 800, null);
    const r = smileAnalysis(pts, smileFrame(null), { mmPerPx: 0.05, source: 'manual' });
    expect(r.measures.length).toBeGreaterThan(6);
    for (const m of r.measures) expect(m.value).not.toMatch(/NaN|Infinity/);
    expect(r.measures.find((m) => m.id === 'linha-media')!.status).toBe('ok');
    expect(r.measures.find((m) => m.id === 'arco')!.value).toBe('consonante');
  });
});

describe('resumo do plano', () => {
  const products: Product[] = [
    { id: 'tx', name: 'Toxina', category: 'toxina', unit: 'U', pack: 100, price: 150000 },
    { id: 'ah', name: 'AH', category: 'acido', unit: 'ml', pack: 1, price: 120000 },
  ];
  const mk = (productId: string, qty: number, stage = 1): Mark => ({ id: Math.random().toString(), kind: 'ponto', productId, qty, region: '', a: P(0, 0), stage });
  it('arredonda embalagens sem erro de ponto flutuante', () => {
    expect(packsFor(0.1 + 0.2 + 0.7, 1)).toBe(1);
    expect(packsFor(2.0000000001, 1)).toBe(2);
    expect(packsFor(101, 100)).toBe(2);
    expect(packsFor(0, 1)).toBe(0);
  });
  it('soma por produto e por etapa, com desconto limitado ao subtotal', () => {
    const marks = [mk('tx', 20), mk('tx', 24), mk('ah', 0.5), mk('ah', 0.5), mk('ah', 0.3, 2)];
    const s = summarize(marks, [{ id: 'd', procId: 'cl', teeth: '', qty: 2, stage: 1 }], products, [{ id: 'cl', name: 'Clareamento', unit: 'arcada', price: 50000 }], 10_000_000);
    const tx = s.products.find((l) => l.product.id === 'tx')!;
    const ah = s.products.find((l) => l.product.id === 'ah')!;
    expect(tx.qty).toBe(44);
    expect(tx.packs).toBe(1);
    expect(ah.packs).toBe(2); // 1 ml na etapa 1 + 0,3 ml na etapa 2
    expect(s.subtotal).toBe(150000 + 2 * 120000 + 2 * 50000);
    expect(s.byStage).toEqual([
      { stage: 1, value: 150000 + 120000 + 100000 },
      { stage: 2, value: 120000 },
    ]);
    expect(s.discount).toBe(s.subtotal);
    expect(s.total).toBe(0);
  });
});
