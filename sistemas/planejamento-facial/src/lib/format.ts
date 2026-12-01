export const nf = (n: number, d = 1) =>
  Number.isFinite(n) ? n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';

export const money = (cents: number) =>
  (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** "1.234,56" ou "1234,5" → centavos */
export function parseMoney(s: string): number {
  const t = s.replace(/[^\d,.-]/g, '');
  const norm = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t;
  const v = Number(norm);
  return Number.isFinite(v) ? Math.round(v * 100) : 0;
}

export function parseNum(s: string): number {
  const v = Number(String(s).replace(',', '.'));
  return Number.isFinite(v) ? v : 0;
}

export function fmtDate(iso?: string): string {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function today(): string {
  const d = new Date();
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export function age(birth?: string, at?: string): number | null {
  if (!birth) return null;
  const b = new Date(birth + 'T12:00:00');
  const ref = at ? new Date(at + 'T12:00:00') : new Date();
  let a = ref.getFullYear() - b.getFullYear();
  const m = ref.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < b.getDate())) a--;
  return Number.isFinite(a) && a >= 0 ? a : null;
}
