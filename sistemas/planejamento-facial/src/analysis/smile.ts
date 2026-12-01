// Análise do sorriso (odontologia estética): linha média, plano incisal, exposição gengival,
// proporções dentárias, corredor bucal e arco do sorriso.
import type { Pt } from '../types';
import { LM, Landmarks } from '../face/mesh';
import { FaceFrame, dist, mid } from './geometry';
import { type Measure, type Scale, within } from './measure';
import { nf } from '../lib/format';

export const SMILE_POINTS: { key: string; label: string; short: string; group: string }[] = [
  { key: 'fm', label: 'Linha média facial (filtro labial)', short: 'LM', group: 'Referências' },
  { key: 'lab', label: 'Borda do lábio superior (sobre o 11/21)', short: 'Lab', group: 'Referências' },
  { key: 'cR', label: 'Comissura interna direita', short: 'CmD', group: 'Referências' },
  { key: 'cL', label: 'Comissura interna esquerda', short: 'CmE', group: 'Referências' },
  { key: 'lbR', label: 'Lábio inferior — lateral direita', short: 'LbD', group: 'Referências' },
  { key: 'lb', label: 'Lábio inferior — centro', short: 'Lb', group: 'Referências' },
  { key: 'lbL', label: 'Lábio inferior — lateral esquerda', short: 'LbE', group: 'Referências' },
  { key: 'mid', label: 'Linha média dental (contato 11/21, borda incisal)', short: 'LMD', group: 'Incisivos centrais' },
  { key: 'z11', label: 'Zênite gengival do 11', short: 'Z11', group: 'Incisivos centrais' },
  { key: 'z21', label: 'Zênite gengival do 21', short: 'Z21', group: 'Incisivos centrais' },
  { key: 'i11', label: 'Borda incisal do 11', short: 'I11', group: 'Incisivos centrais' },
  { key: 'i21', label: 'Borda incisal do 21', short: 'I21', group: 'Incisivos centrais' },
  { key: 'p1211', label: 'Contato 12/11', short: '12|11', group: 'Larguras aparentes' },
  { key: 'p2122', label: 'Contato 21/22', short: '21|22', group: 'Larguras aparentes' },
  { key: 'p1312', label: 'Contato 13/12', short: '13|12', group: 'Larguras aparentes' },
  { key: 'p2223', label: 'Contato 22/23', short: '22|23', group: 'Larguras aparentes' },
  { key: 'd13', label: 'Distal do 13 (vista frontal)', short: 'D13', group: 'Larguras aparentes' },
  { key: 'd23', label: 'Distal do 23 (vista frontal)', short: 'D23', group: 'Larguras aparentes' },
  { key: 'c13', label: 'Ponta de cúspide do 13', short: 'C13', group: 'Plano incisal' },
  { key: 'c23', label: 'Ponta de cúspide do 23', short: 'C23', group: 'Plano incisal' },
  { key: 'dR', label: 'Último dente visível à direita', short: 'UD', group: 'Corredor bucal' },
  { key: 'dL', label: 'Último dente visível à esquerda', short: 'UE', group: 'Corredor bucal' },
];

/** Posições iniciais a partir da malha (ou do centro da foto, num sorriso aproximado sem olhos). */
export function defaultSmilePoints(w: number, h: number, lm: Landmarks | null): Record<string, Pt> {
  let U: Pt, L: Pt, cR: Pt, cL: Pt, frame: FaceFrame, lbR: Pt, lbL: Pt, fm: Pt;
  if (lm) {
    U = lm.p(LM.stomionSup);
    L = lm.p(LM.stomionInf);
    cR = lm.p(LM.innerMouthR);
    cL = lm.p(LM.innerMouthL);
    lbR = lm.p(88);
    lbL = lm.p(318);
    fm = lm.p(LM.labraleSup);
    frame = new FaceFrame(lm.p(LM.pupilR), lm.p(LM.pupilL));
  } else {
    U = { x: w / 2, y: h * 0.38 };
    L = { x: w / 2, y: h * 0.66 };
    cR = { x: w * 0.12, y: h * 0.5 };
    cL = { x: w * 0.88, y: h * 0.5 };
    lbR = { x: w * 0.3, y: h * 0.62 };
    lbL = { x: w * 0.7, y: h * 0.62 };
    fm = { x: w / 2, y: h * 0.2 };
    frame = new FaceFrame({ x: 0, y: 0 }, { x: 1, y: 0 });
  }
  const W = Math.abs(frame.to(cL).x - frame.to(cR).x);
  const oU = frame.to(U);
  const oL = frame.to(L);
  const hh = Math.max(oL.y - oU.y, W * 0.12);
  const cx = frame.to(fm).x;
  const incY = oU.y + 0.62 * hh;
  const at = (x: number, y: number) => frame.from({ x, y });
  return {
    fm,
    lab: U,
    cR,
    cL,
    lbR,
    lb: L,
    lbL,
    mid: at(cx, incY),
    z11: at(cx - 0.085 * W, oU.y - 0.04 * hh),
    z21: at(cx + 0.085 * W, oU.y - 0.04 * hh),
    i11: at(cx - 0.085 * W, incY),
    i21: at(cx + 0.085 * W, incY),
    p1211: at(cx - 0.17 * W, incY - 0.06 * hh),
    p2122: at(cx + 0.17 * W, incY - 0.06 * hh),
    p1312: at(cx - 0.276 * W, incY - 0.12 * hh),
    p2223: at(cx + 0.276 * W, incY - 0.12 * hh),
    d13: at(cx - 0.342 * W, incY - 0.2 * hh),
    d23: at(cx + 0.342 * W, incY - 0.2 * hh),
    c13: at(cx - 0.31 * W, incY - 0.08 * hh),
    c23: at(cx + 0.31 * W, incY - 0.08 * hh),
    dR: at(cx - 0.44 * W, incY - 0.3 * hh),
    dL: at(cx + 0.44 * W, incY - 0.3 * hh),
  };
}

export interface SmileResult {
  measures: Measure[];
  frame: FaceFrame;
}

export function smileAnalysis(p: Record<string, Pt>, frame: FaceFrame, scale: Scale): SmileResult {
  const q = (k: string) => frame.to(p[k]);
  const toMM = (px: number) => (scale ? px * scale.mmPerPx : null);
  const fmm = (px: number, signed = false) => {
    const v = toMM(px);
    if (v === null) return `${nf(px, 0)} px`;
    return `${signed && v > 0 ? '+' : ''}${nf(v, 1)} mm`;
  };
  const M: Measure[] = [];

  // Linha média dental × facial
  const dev = q('mid').x - q('fm').x;
  const devMM = toMM(Math.abs(dev));
  M.push({
    id: 'linha-media',
    group: 'Linha média',
    label: 'Desvio da linha média dental',
    value: `${fmm(Math.abs(dev))} ${Math.abs(dev) < 0.5 ? '' : dev > 0 ? 'para a esquerda' : 'para a direita'}`,
    num: devMM ?? undefined,
    ref: 'até 2 mm',
    status: devMM === null ? 'info' : devMM <= 2 ? 'ok' : 'atencao',
  });
  const top = frame.to(mid(p.z11, p.z21));
  const bot = q('mid');
  const incl = (Math.atan2(bot.x - top.x, bot.y - top.y) * 180) / Math.PI;
  M.push({
    id: 'linha-media-incl',
    group: 'Linha média',
    label: 'Inclinação da linha média dental',
    value: `${nf(Math.abs(incl), 1)}°`,
    num: incl,
    ref: 'vertical (até 2,5°)',
    status: Math.abs(incl) <= 2.5 ? 'ok' : 'atencao',
  });

  // Plano incisal (cúspides 13–23) × linha bipupilar
  const c13 = q('c13');
  const c23 = q('c23');
  const cant = (Math.atan2(c23.y - c13.y, c23.x - c13.x) * 180) / Math.PI;
  M.push({
    id: 'plano-incisal',
    group: 'Plano incisal',
    label: 'Plano incisal (13–23) × linha bipupilar',
    value: `${nf(Math.abs(cant), 1)}° ${Math.abs(cant) < 0.3 ? '' : cant > 0 ? '(esquerda mais baixa)' : '(direita mais baixa)'}`,
    num: cant,
    ref: 'paralelo (até 2°)',
    status: Math.abs(cant) <= 2 ? 'ok' : 'atencao',
  });

  // Exposição gengival: zênite acima da borda do lábio = gengiva aparecendo
  const zen = (q('z11').y + q('z21').y) / 2;
  const expo = q('lab').y < zen ? zen - q('lab').y : -(q('lab').y - zen);
  const expoMM = toMM(expo);
  M.push({
    id: 'gengiva',
    group: 'Gengiva',
    label: 'Exposição gengival no sorriso',
    value: expo >= 0 ? fmm(expo) : `lábio cobre ${fmm(-expo)} do dente`,
    num: expoMM ?? undefined,
    ref: '0 a 2 mm (até 3 mm aceitável)',
    status: expoMM === null ? 'info' : expoMM > 3 ? 'atencao' : expoMM < -2 ? 'atencao' : 'ok',
    hint: expoMM !== null && expoMM > 3 ? 'Sorriso gengival.' : expoMM !== null && expoMM < -2 ? 'Linha do sorriso baixa.' : undefined,
  });

  // Larguras aparentes
  const xs = {
    d13: q('d13').x,
    p1312: q('p1312').x,
    p1211: q('p1211').x,
    mid: q('mid').x,
    p2122: q('p2122').x,
    p2223: q('p2223').x,
    d23: q('d23').x,
  };
  const w11 = Math.abs(xs.mid - xs.p1211);
  const w21 = Math.abs(xs.p2122 - xs.mid);
  const w12 = Math.abs(xs.p1211 - xs.p1312);
  const w22 = Math.abs(xs.p2223 - xs.p2122);
  const w13 = Math.abs(xs.p1312 - xs.d13);
  const w23 = Math.abs(xs.d23 - xs.p2223);
  const h11 = dist(p.z11, p.i11);
  const h21 = dist(p.z21, p.i21);
  const wh = ((w11 / h11 + w21 / h21) / 2) * 100;
  M.push({
    id: 'central-wh',
    group: 'Proporções dentárias',
    label: 'Largura ÷ altura dos incisivos centrais',
    value: `${nf(wh, 0)}% (11: ${fmm(w11)} × ${fmm(h11)})`,
    num: wh,
    ref: '75% a 80%',
    status: within(wh, 72, 86) ? 'ok' : 'atencao',
    hint: wh > 86 ? 'Centrais curtos/quadrados.' : wh < 72 ? 'Centrais longos/estreitos.' : undefined,
  });
  const latCen = (w12 / w11 + w22 / w21) / 2;
  const canLat = (w13 / w12 + w23 / w22) / 2;
  M.push({
    id: 'proporcao-aurea',
    group: 'Proporções dentárias',
    label: 'Largura aparente: lateral ÷ central · canino ÷ lateral',
    value: `${nf(latCen, 2)} · ${nf(canLat, 2)}`,
    num: latCen,
    ref: '0,62 (proporção áurea) a 0,70 (RED)',
    status: within(latCen, 0.56, 0.78) && within(canLat, 0.52, 0.8) ? 'ok' : 'atencao',
  });
  const simW = Math.min(w11, w21) / Math.max(w11, w21);
  M.push({
    id: 'centrais-simetria',
    group: 'Proporções dentárias',
    label: 'Simetria de largura 11 × 21',
    value: `${Math.round(simW * 100)}%`,
    num: simW,
    ref: 'acima de 95%',
    status: simW >= 0.95 ? 'ok' : 'atencao',
  });

  // Corredor bucal
  const Wc = Math.abs(q('cL').x - q('cR').x);
  const Wd = Math.abs(q('dL').x - q('dR').x);
  const corr = ((Wc - Wd) / Wc) * 100;
  M.push({
    id: 'corredor',
    group: 'Sorriso',
    label: 'Corredor bucal',
    value: `${nf(corr, 0)}%`,
    num: corr,
    ref: '≈ 10% a 15%',
    status: within(corr, 5, 20) ? 'ok' : 'atencao',
    hint: corr > 20 ? 'Corredor amplo (sorriso "estreito").' : corr < 5 ? 'Corredor ausente.' : undefined,
  });

  // Arco do sorriso: curvatura das bordas incisais × curvatura do lábio inferior
  const span = Math.abs(c23.x - c13.x) || 1;
  const incisal = ((q('i11').y + q('i21').y) / 2 - (c13.y + c23.y) / 2) / span;
  const lip = (q('lb').y - (q('lbR').y + q('lbL').y) / 2) / (Math.abs(q('lbL').x - q('lbR').x) || 1);
  let arco: string;
  let st: Measure['status'] = 'ok';
  if (incisal < -0.01) {
    arco = 'reverso';
    st = 'atencao';
  } else if (incisal < 0.015) {
    arco = 'plano';
    st = 'atencao';
  } else if (lip > 0 && incisal > lip * 0.4) arco = 'consonante';
  else {
    arco = 'pouco consonante';
    st = 'atencao';
  }
  M.push({
    id: 'arco',
    group: 'Sorriso',
    label: 'Arco do sorriso',
    value: arco,
    num: incisal,
    ref: 'consonante (bordas incisais acompanham o lábio inferior)',
    status: st,
  });
  return { measures: M, frame };
}

export function smileFrame(lm: Landmarks | null): FaceFrame {
  return lm ? new FaceFrame(lm.p(LM.pupilR), lm.p(LM.pupilL)) : new FaceFrame({ x: 0, y: 0 }, { x: 1, y: 0 });
}
