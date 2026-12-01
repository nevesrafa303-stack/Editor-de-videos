import type { DentalItem, DentalProc, Mark, Product } from '../types';

export interface ProductLine {
  product: Product;
  qty: number; // total (U, ml, fios…)
  packs: number; // embalagens necessárias (arredonda para cima)
  value: number; // centavos
  points: number;
}

export interface DentalLine {
  item: DentalItem;
  proc: DentalProc | undefined;
  value: number;
}

export interface PlanSummary {
  products: ProductLine[];
  dental: DentalLine[];
  byStage: { stage: number; value: number }[];
  subtotal: number;
  discount: number;
  total: number;
}

/** Embalagens: arredonda para cima com tolerância para erro de ponto flutuante (2,0000001 ml → 2). */
export function packsFor(qty: number, pack: number): number {
  if (qty <= 0) return 0;
  if (pack <= 0) return 1;
  return Math.ceil(qty / pack - 1e-9);
}

export function summarize(marks: Mark[], dental: DentalItem[], products: Product[], procs: DentalProc[], discount = 0): PlanSummary {
  const pmap = new Map(products.map((p) => [p.id, p]));
  const lines = new Map<string, ProductLine>();
  const stageVal = new Map<number, number>();
  // agrupa por produto e por etapa (cada etapa compra suas embalagens)
  const byProdStage = new Map<string, number>();
  for (const m of marks) {
    const p = pmap.get(m.productId);
    if (!p) continue;
    const l = lines.get(p.id) ?? { product: p, qty: 0, packs: 0, value: 0, points: 0 };
    l.qty += m.qty;
    l.points += 1;
    lines.set(p.id, l);
    const key = `${p.id}|${m.stage}`;
    byProdStage.set(key, (byProdStage.get(key) ?? 0) + m.qty);
  }
  for (const [key, qty] of byProdStage) {
    const [pid, st] = key.split('|');
    const p = pmap.get(pid)!;
    const packs = packsFor(qty, p.pack);
    const l = lines.get(pid)!;
    l.packs += packs;
    l.value += packs * p.price;
    stageVal.set(Number(st), (stageVal.get(Number(st)) ?? 0) + packs * p.price);
  }
  const dmap = new Map(procs.map((p) => [p.id, p]));
  const dl: DentalLine[] = dental.map((item) => {
    const proc = dmap.get(item.procId);
    const value = (proc?.price ?? 0) * item.qty;
    stageVal.set(item.stage, (stageVal.get(item.stage) ?? 0) + value);
    return { item, proc, value };
  });
  const subtotal = [...lines.values()].reduce((s, l) => s + l.value, 0) + dl.reduce((s, l) => s + l.value, 0);
  const disc = Math.min(Math.max(0, discount), subtotal);
  return {
    products: [...lines.values()].sort((a, b) => a.product.name.localeCompare(b.product.name)),
    dental: dl,
    byStage: [...stageVal.entries()].sort((a, b) => a[0] - b[0]).map(([stage, value]) => ({ stage, value })),
    subtotal,
    discount: disc,
    total: subtotal - disc,
  };
}

export const UNIT_LABEL: Record<string, string> = {
  U: 'U',
  ml: 'ml',
  fio: 'fio(s)',
  sessão: 'sessão(ões)',
  frasco: 'frasco(s)',
};
