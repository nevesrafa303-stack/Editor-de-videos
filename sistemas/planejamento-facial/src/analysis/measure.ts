export type Status = 'ok' | 'atencao' | 'info';

export interface Measure {
  id: string;
  group: string;
  label: string;
  value: string; // texto pronto ("33% · 34% · 33%")
  num?: number; // valor principal, para comparar avaliações
  ref?: string; // referência clínica usada
  status: Status;
  hint?: string;
}

/** Escala da foto: mm por px (null = sem calibração). */
export type Scale = { mmPerPx: number; source: 'iris' | 'manual' } | null;

export const within = (v: number, lo: number, hi: number) => v >= lo && v <= hi;
