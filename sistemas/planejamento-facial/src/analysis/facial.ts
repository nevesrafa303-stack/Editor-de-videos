// Análise facial frontal a partir da malha + pontos ajustados à mão.
import type { Pt } from '../types';
import { IRIS_MM, LM, Landmarks, irisDiameterPx } from '../face/mesh';
import { FaceFrame, dist, mid } from './geometry';
import { type Measure, type Scale, within } from './measure';
import { nf } from '../lib/format';

/** Pontos que a Dra pode arrastar na aba Medidas (o resto vem da malha). */
export const FRONTAL_HANDLES: { key: string; label: string; lm: number; needsAdjust?: boolean }[] = [
  { key: 'tri', label: 'Tríquio (linha do cabelo)', lm: LM.forehead, needsAdjust: true },
  { key: 'gla', label: 'Glabela', lm: LM.glabella },
  { key: 'sn', label: 'Subnasal', lm: LM.subnasale },
  { key: 'ls', label: 'Lábio superior', lm: LM.labraleSup },
  { key: 'sto', label: 'Estômio', lm: LM.stomionSup },
  { key: 'li', label: 'Lábio inferior', lm: LM.labraleInf },
  { key: 'me', label: 'Mento', lm: LM.menton },
];

export interface FrontalKP {
  tri: Pt;
  gla: Pt;
  na: Pt;
  sn: Pt;
  ls: Pt;
  sto: Pt;
  li: Pt;
  me: Pt;
  pupilR: Pt;
  pupilL: Pt;
  exR: Pt;
  enR: Pt;
  enL: Pt;
  exL: Pt;
  alarR: Pt;
  alarL: Pt;
  chR: Pt;
  chL: Pt;
  zyR: Pt;
  zyL: Pt;
  goR: Pt;
  goL: Pt;
  browR: Pt;
  browL: Pt;
  browTailR: Pt;
  browTailL: Pt;
  tip: Pt;
  limbR: Pt; // limbo medial da íris
  limbL: Pt;
}

export function frontalKeypoints(lm: Landmarks, over: Record<string, Pt> = {}): FrontalKP {
  const P = (i: number) => lm.p(i);
  const stoAuto = mid(P(LM.stomionSup), P(LM.stomionInf));
  // limbo medial = ponto da íris mais próximo da linha média
  const pupR = P(LM.pupilR);
  const pupL = P(LM.pupilL);
  const frame = new FaceFrame(pupR, pupL);
  const pick = (ids: readonly number[], side: 1 | -1) =>
    ids.map(P).reduce((best, p) => (side * frame.to(p).x > side * frame.to(best).x ? p : best));
  return {
    tri: over.tri ?? P(LM.forehead),
    gla: over.gla ?? P(LM.glabella),
    na: P(LM.nasion),
    sn: over.sn ?? P(LM.subnasale),
    ls: over.ls ?? P(LM.labraleSup),
    sto: over.sto ?? stoAuto,
    li: over.li ?? P(LM.labraleInf),
    me: over.me ?? P(LM.menton),
    pupilR: pupR,
    pupilL: pupL,
    exR: P(LM.exR),
    enR: P(LM.enR),
    enL: P(LM.enL),
    exL: P(LM.exL),
    alarR: P(LM.alarR),
    alarL: P(LM.alarL),
    chR: P(LM.cheilionR),
    chL: P(LM.cheilionL),
    zyR: P(LM.zygionR),
    zyL: P(LM.zygionL),
    goR: P(LM.gonionR),
    goL: P(LM.gonionL),
    browR: P(LM.browApexR),
    browL: P(LM.browApexL),
    browTailR: P(LM.browTailR),
    browTailL: P(LM.browTailL),
    tip: P(LM.pronasale),
    limbR: pick(LM.irisR, 1),
    limbL: pick(LM.irisL, -1),
  };
}

export function photoScale(lm: Landmarks | null, calib?: { a: Pt; b: Pt; mm: number }): Scale {
  if (calib && calib.mm > 0) {
    const px = dist(calib.a, calib.b);
    if (px > 1) return { mmPerPx: calib.mm / px, source: 'manual' };
  }
  if (lm) {
    const d = irisDiameterPx(lm);
    if (d > 4) return { mmPerPx: IRIS_MM / d, source: 'iris' };
  }
  return null;
}

export interface FrontalResult {
  measures: Measure[];
  frame: FaceFrame;
  kp: FrontalKP;
  /** y (no referencial do rosto) das linhas dos terços: tríquio, glabela, subnasal, mento */
  thirds: number[];
  /** x (no referencial do rosto) das linhas dos quintos */
  fifths: number[];
  midX: number;
  symmetry: number;
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

export function frontalAnalysis(kp: FrontalKP, scale: Scale, lipsApart = false): FrontalResult {
  const F = new FaceFrame(kp.pupilR, kp.pupilL);
  const q = (p: Pt) => F.to(p);
  const mm = (px: number) => (scale ? `${nf(px * scale.mmPerPx, 1)} mm` : `${Math.round(px)} px`);
  const M: Measure[] = [];

  // ---- Terços faciais
  const yT = q(kp.tri).y;
  const yG = q(kp.gla).y;
  const yS = q(kp.sn).y;
  const yM = q(kp.me).y;
  const t1 = yG - yT;
  const t2 = yS - yG;
  const t3 = yM - yS;
  const tt = t1 + t2 + t3;
  const parts = [t1 / tt, t2 / tt, t3 / tt];
  const maxDev = Math.max(...parts.map((p) => Math.abs(p - 1 / 3)));
  M.push({
    id: 'tercos',
    group: 'Proporções verticais',
    label: 'Terços faciais (superior · médio · inferior)',
    value: parts.map(pct).join(' · '),
    num: parts[2],
    ref: '1 : 1 : 1 (33% cada)',
    status: maxDev <= 0.03 ? 'ok' : 'atencao',
    hint:
      maxDev > 0.03
        ? `Maior diferença no terço ${['superior', 'médio', 'inferior'][parts.map((p) => Math.abs(p - 1 / 3)).indexOf(maxDev)]}. Confira se o tríquio está na linha do cabelo.`
        : undefined,
  });

  // ---- Terço inferior: subnasal–estômio : estômio–mento = 1 : 2
  const yStoV = q(kp.sto).y;
  const up = (yStoV - yS) / (yM - yS);
  M.push({
    id: 'terco-inferior',
    group: 'Proporções verticais',
    label: 'Terço inferior (subnasal→estômio · estômio→mento)',
    value: `${pct(up)} · ${pct(1 - up)}`,
    num: up,
    ref: '1 : 2 (33% · 67%)',
    status: within(up, 0.29, 0.37) ? 'ok' : 'atencao',
    hint: up < 0.29 ? 'Lábio superior curto ou mento longo.' : up > 0.37 ? 'Lábio superior longo ou mento curto.' : undefined,
  });

  // ---- Lábios: altura superior : inferior = 1 : 1,6
  const hUp = q(kp.sto).y - q(kp.ls).y;
  const hLo = q(kp.li).y - q(kp.sto).y;
  const lipR = hLo / (hUp || 1);
  M.push({
    id: 'labios',
    group: 'Lábios',
    label: 'Proporção dos lábios (superior : inferior)',
    value: `1 : ${nf(lipR, 2)}`,
    num: lipR,
    ref: '1 : 1,6',
    status: within(lipR, 1.3, 1.9) ? 'ok' : 'atencao',
    hint: lipsApart ? 'Boca entreaberta na foto: a proporção pode variar.' : lipR < 1.3 ? 'Lábio superior proporcionalmente volumoso.' : lipR > 1.9 ? 'Lábio superior proporcionalmente fino.' : undefined,
  });
  M.push({
    id: 'labios-altura',
    group: 'Lábios',
    label: 'Altura do lábio superior · inferior',
    value: `${mm(hUp)} · ${mm(hLo)}`,
    status: 'info',
  });
  const mouthW = q(kp.chL).x - q(kp.chR).x;
  const limbW = q(kp.limbL).x - q(kp.limbR).x;
  const mouthR = mouthW / (limbW || 1);
  M.push({
    id: 'boca-largura',
    group: 'Lábios',
    label: 'Largura da boca ÷ distância entre limbos mediais',
    value: `${nf(mouthR, 2)} (${mm(mouthW)})`,
    num: mouthR,
    ref: '≈ 1,0 (comissuras na vertical do limbo medial da íris)',
    status: within(mouthR, 0.9, 1.12) ? 'ok' : 'atencao',
  });

  // ---- Quintos
  const xs = [kp.zyR, kp.exR, kp.enR, kp.enL, kp.exL, kp.zyL].map((p) => q(p).x);
  const W = xs[5] - xs[0];
  const fifths = [0, 1, 2, 3, 4].map((i) => (xs[i + 1] - xs[i]) / W);
  const fDev = Math.max(...fifths.map((f) => Math.abs(f - 0.2)));
  M.push({
    id: 'quintos',
    group: 'Proporções horizontais',
    label: 'Quintos faciais',
    value: fifths.map(pct).join(' · '),
    num: fifths[2],
    ref: '5 partes iguais (20% cada)',
    status: fDev <= 0.03 ? 'ok' : 'atencao',
    hint: fifths[2] > 0.23 ? 'Olhos afastados em relação à largura do rosto.' : fifths[2] < 0.17 ? 'Olhos próximos em relação à largura do rosto.' : undefined,
  });

  // ---- Nariz
  const alarW = q(kp.alarL).x - q(kp.alarR).x;
  const intercanthal = xs[3] - xs[2];
  const noseR = alarW / (intercanthal || 1);
  M.push({
    id: 'nariz-base',
    group: 'Nariz',
    label: 'Base nasal ÷ distância intercantal',
    value: `${nf(noseR, 2)} (${mm(alarW)} · ${mm(intercanthal)})`,
    num: noseR,
    ref: '≈ 1,0',
    status: within(noseR, 0.9, 1.12) ? 'ok' : 'atencao',
    hint: noseR > 1.12 ? 'Base nasal mais larga que a distância entre os olhos.' : undefined,
  });

  // ---- Olhos
  const tilt = (en: Pt, ex: Pt) => {
    const a = q(en);
    const b = q(ex);
    return (Math.atan2(a.y - b.y, Math.abs(b.x - a.x)) * 180) / Math.PI; // + = canto externo mais alto
  };
  const tR = tilt(kp.enR, kp.exR);
  const tL = tilt(kp.enL, kp.exL);
  M.push({
    id: 'cantal',
    group: 'Olhos e sobrancelhas',
    label: 'Inclinação cantal (D · E)',
    value: `${nf(tR, 1)}° · ${nf(tL, 1)}°`,
    num: (tR + tL) / 2,
    ref: 'positiva (canto externo acima do interno)',
    status: tR >= 0 && tL >= 0 ? 'ok' : 'atencao',
    hint: tR < 0 || tL < 0 ? 'Inclinação negativa: olhar cansado/caído.' : undefined,
  });
  const browH = (b: Pt, p: Pt) => q(p).y - q(b).y;
  const bR = browH(kp.browR, kp.pupilR);
  const bL = browH(kp.browL, kp.pupilL);
  M.push({
    id: 'sobrancelhas',
    group: 'Olhos e sobrancelhas',
    label: 'Altura do ápice da sobrancelha sobre a pupila (D · E)',
    value: `${mm(bR)} · ${mm(bL)}`,
    num: Math.abs(bR - bL) / Math.max(bR, bL),
    ref: 'lados semelhantes',
    status: Math.abs(bR - bL) / Math.max(bR, bL) <= 0.1 ? 'ok' : 'atencao',
    hint: Math.abs(bR - bL) / Math.max(bR, bL) > 0.1 ? `Sobrancelha ${bR > bL ? 'direita' : 'esquerda'} mais alta.` : undefined,
  });

  // ---- Simetria (distância de cada par à vertical que passa no násio)
  const midX = q(kp.na).x;
  const pairs: [string, Pt, Pt][] = [
    ['cantos externos', kp.exR, kp.exL],
    ['cantos internos', kp.enR, kp.enL],
    ['pupilas', kp.pupilR, kp.pupilL],
    ['sobrancelhas', kp.browR, kp.browL],
    ['asas do nariz', kp.alarR, kp.alarL],
    ['comissuras', kp.chR, kp.chL],
    ['zigomas', kp.zyR, kp.zyL],
    ['ângulos da mandíbula', kp.goR, kp.goL],
  ];
  const sym = pairs.map(([name, r, l]) => {
    const dr = Math.abs(midX - q(r).x);
    const dl = Math.abs(q(l).x - midX);
    return { name, s: Math.min(dr, dl) / (Math.max(dr, dl) || 1), bigger: dr > dl ? 'direito' : 'esquerdo' };
  });
  const symIdx = sym.reduce((s, v) => s + v.s, 0) / sym.length;
  const worst = sym.reduce((a, b) => (b.s < a.s ? b : a));
  M.push({
    id: 'simetria',
    group: 'Simetria',
    label: 'Índice de simetria horizontal',
    value: pct(symIdx),
    num: symIdx,
    ref: 'quanto mais perto de 100%, mais simétrico',
    status: symIdx >= 0.93 ? 'ok' : 'atencao',
    hint: worst.s < 0.9 ? `Maior diferença: ${worst.name} (lado ${worst.bigger} mais afastado da linha média).` : undefined,
  });
  const chinDev = q(kp.me).x - midX;
  const tipDev = q(kp.tip).x - midX;
  M.push({
    id: 'desvios',
    group: 'Simetria',
    label: 'Desvio da ponta do nariz · do mento',
    value: `${mm(Math.abs(tipDev))} ${tipDev === 0 ? '' : tipDev > 0 ? '(E)' : '(D)'} · ${mm(Math.abs(chinDev))} ${chinDev > 0 ? '(E)' : '(D)'}`,
    ref: 'centralizados na linha média',
    status: scale ? (Math.abs(chinDev * scale.mmPerPx) <= 2.5 && Math.abs(tipDev * scale.mmPerPx) <= 2 ? 'ok' : 'atencao') : 'info',
  });
  const commTilt = (Math.atan2(q(kp.chL).y - q(kp.chR).y, q(kp.chL).x - q(kp.chR).x) * 180) / Math.PI;
  M.push({
    id: 'comissuras',
    group: 'Simetria',
    label: 'Inclinação da linha das comissuras',
    value: `${nf(Math.abs(commTilt), 1)}° ${Math.abs(commTilt) < 0.05 ? '' : commTilt > 0 ? '(E mais baixa)' : '(D mais baixa)'}`,
    num: commTilt,
    ref: 'paralela à linha bipupilar (0°)',
    status: Math.abs(commTilt) <= 2 ? 'ok' : 'atencao',
  });

  // ---- Contorno
  const bigon = q(kp.goL).x - q(kp.goR).x;
  M.push({
    id: 'mandibula',
    group: 'Contorno',
    label: 'Largura bigoníaca ÷ bizigomática',
    value: `${pct(bigon / W)} (${mm(bigon)} · ${mm(W)})`,
    num: bigon / W,
    ref: 'comparar com o objetivo (afinar × definir)',
    status: 'info',
  });
  const faceH = yM - yT;
  M.push({
    id: 'altura-largura',
    group: 'Contorno',
    label: 'Altura do rosto ÷ largura bizigomática',
    value: nf(faceH / W, 2),
    num: faceH / W,
    ref: '≈ 1,3 a 1,6 (oval)',
    status: 'info',
  });
  M.push({
    id: 'roll',
    group: 'Qualidade da foto',
    label: 'Inclinação da cabeça na foto',
    value: `${nf(Math.abs(F.roll), 1)}°`,
    ref: 'até 3° (as medidas compensam, mas a simetria fica mais confiável)',
    status: Math.abs(F.roll) <= 3 ? 'ok' : 'atencao',
  });

  return {
    measures: M,
    frame: F,
    kp,
    thirds: [yT, yG, yS, yM],
    fifths: xs,
    midX,
    symmetry: symIdx,
  };
}
