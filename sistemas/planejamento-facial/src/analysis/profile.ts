// Análise de perfil: pontos marcados (ou pré-posicionados) pela Dra.
import type { Pt } from '../types';
import { LM, Landmarks } from '../face/mesh';
import { angleAt, angleVec, cross, dist, signedDistToLine, sub } from './geometry';
import { type Measure, type Scale, within } from './measure';
import { nf } from '../lib/format';

export const PROFILE_POINTS: { key: string; label: string; short: string }[] = [
  { key: 'G', label: 'Glabela', short: 'G' },
  { key: 'N', label: 'Násio', short: 'N' },
  { key: 'Prn', label: 'Ponta do nariz (pronasal)', short: 'Prn' },
  { key: 'Ac', label: 'Sulco alar', short: 'Ac' },
  { key: 'Cm', label: 'Columela', short: 'Cm' },
  { key: 'Sn', label: 'Subnasal', short: 'Sn' },
  { key: 'Ls', label: 'Lábio superior', short: 'Ls' },
  { key: 'Li', label: 'Lábio inferior', short: 'Li' },
  { key: 'Pg', label: 'Pogônio mole (mento)', short: "Pg'" },
  { key: 'Me', label: 'Mentoniano', short: "Me'" },
  { key: 'C', label: 'Ponto cervical', short: 'C' },
];

// Molde para perfil olhando para a direita (coordenadas relativas à imagem).
const TEMPLATE: Record<string, Pt> = {
  G: { x: 0.6, y: 0.3 },
  N: { x: 0.59, y: 0.36 },
  Prn: { x: 0.71, y: 0.5 },
  Ac: { x: 0.62, y: 0.52 },
  Cm: { x: 0.67, y: 0.545 },
  Sn: { x: 0.63, y: 0.56 },
  Ls: { x: 0.645, y: 0.62 },
  Li: { x: 0.635, y: 0.69 },
  Pg: { x: 0.615, y: 0.78 },
  Me: { x: 0.57, y: 0.83 },
  C: { x: 0.42, y: 0.86 },
};

/** Pontos iniciais: malha (se o MediaPipe achou o rosto) ou molde, espelhado conforme o lado. */
export function defaultProfilePoints(w: number, h: number, facingRight: boolean, lm: Landmarks | null): Record<string, Pt> {
  const out: Record<string, Pt> = {};
  for (const [k, p] of Object.entries(TEMPLATE)) {
    out[k] = { x: (facingRight ? p.x : 1 - p.x) * w, y: p.y * h };
  }
  if (lm) {
    const P = (i: number) => lm.p(i);
    // asa do nariz mais próxima da câmera (menor z)
    const ac = lm.z(LM.alarR) < lm.z(LM.alarL) ? P(LM.alarR) : P(LM.alarL);
    Object.assign(out, {
      G: P(LM.glabella),
      N: P(LM.nasion),
      Prn: P(LM.noseTip),
      Ac: ac,
      Cm: P(94),
      Sn: P(LM.subnasale),
      Ls: P(LM.labraleSup),
      Li: P(LM.labraleInf),
      Pg: P(LM.chin),
      Me: P(LM.menton),
    });
    const fh = dist(out.N, out.Me);
    const dir = out.Prn.x > out.N.x ? 1 : -1;
    out.C = { x: out.Me.x - dir * 0.35 * fh, y: out.Me.y + 0.12 * fh };
  }
  return out;
}

export function profileAnalysis(p: Record<string, Pt>, scale: Scale): { measures: Measure[]; facingRight: boolean } {
  const M: Measure[] = [];
  const facingRight = p.Prn.x > p.C.x;
  const len = (px: number) => (scale ? px * scale.mmPerPx : null);

  const nf_ = angleAt(p.G, p.N, p.Prn);
  M.push({
    id: 'nasofrontal',
    group: 'Nariz',
    label: 'Ângulo nasofrontal (G–N–Prn)',
    value: `${nf(nf_, 0)}°`,
    num: nf_,
    ref: '115° a 135°',
    status: within(nf_, 115, 135) ? 'ok' : 'atencao',
  });
  const nl = angleAt(p.Cm, p.Sn, p.Ls);
  M.push({
    id: 'nasolabial',
    group: 'Nariz',
    label: 'Ângulo nasolabial (Cm–Sn–Ls)',
    value: `${nf(nl, 0)}°`,
    num: nl,
    ref: '90°–105° (masc.) · 95°–115° (fem.)',
    status: within(nl, 90, 115) ? 'ok' : 'atencao',
    hint: nl < 90 ? 'Ponta nasal caída / ângulo fechado.' : nl > 115 ? 'Ponta nasal muito rodada para cima.' : undefined,
  });
  // Goode: projeção da ponta (Prn até a reta N–Ac) ÷ comprimento nasal (N–Prn)
  const proj = Math.abs(signedDistToLine(p.Prn, p.N, p.Ac));
  const goode = proj / (dist(p.N, p.Prn) || 1);
  M.push({
    id: 'goode',
    group: 'Nariz',
    label: 'Projeção da ponta (razão de Goode)',
    value: nf(goode, 2),
    num: goode,
    ref: '0,55 a 0,60',
    status: within(goode, 0.53, 0.62) ? 'ok' : 'atencao',
    hint: goode < 0.53 ? 'Ponta pouco projetada.' : goode > 0.62 ? 'Ponta muito projetada.' : undefined,
  });

  // Linha E de Ricketts (Prn–Pg'): negativo = atrás da linha
  const front = facingRight ? 1 : -1;
  // distância com sinal à reta Prn→Pg': positiva quando o ponto está à frente (do lado do nariz)
  const d = sub(p.Pg, p.Prn);
  const aheadSide = Math.sign(cross(d, { x: front, y: 0 })) || 1;
  const eDist = (q: Pt) => signedDistToLine(q, p.Prn, p.Pg) * aheadSide;
  const ls = eDist(p.Ls);
  const li = eDist(p.Li);
  const fmt = (px: number) => {
    const v = len(px);
    return v === null ? `${nf(px, 0)} px` : `${v > 0 ? '+' : ''}${nf(v, 1)} mm`;
  };
  M.push({
    id: 'linha-e',
    group: 'Lábios e mento',
    label: 'Linha E de Ricketts — lábio superior · inferior',
    value: `${fmt(ls)} · ${fmt(li)}`,
    num: len(li) ?? undefined,
    ref: '≈ −4 mm · −2 mm (atrás da linha)',
    status: scale ? (len(ls)! <= 0 && len(li)! <= 1 ? 'ok' : 'atencao') : 'info',
    hint: !scale ? 'Calibre a régua (2 pontos + medida real) para ver em mm.' : len(li)! > 1 ? 'Lábios à frente da linha: perfil biprotruso ou mento retraído.' : undefined,
  });

  // Ângulo mentocervical: reta G–Pg' × reta Me'–C
  // ângulo entre a reta facial (subindo para G) e a reta do pescoço (indo para C)
  const mcAngle = angleVec(sub(p.G, p.Pg), sub(p.C, p.Me));
  M.push({
    id: 'mentocervical',
    group: 'Lábios e mento',
    label: 'Ângulo mentocervical',
    value: `${nf(mcAngle, 0)}°`,
    num: mcAngle,
    ref: '80° a 95°',
    status: within(mcAngle, 80, 95) ? 'ok' : 'atencao',
    hint: mcAngle > 95 ? 'Ângulo aberto: papada ou mento retraído.' : undefined,
  });

  // Mento em relação à vertical do násio (perpendicular à horizontal da foto)
  const pgAhead = (p.Pg.x - p.N.x) * front;
  M.push({
    id: 'mento-nasio',
    group: 'Lábios e mento',
    label: 'Pogônio em relação à vertical do násio',
    value: fmt(pgAhead),
    num: len(pgAhead) ?? undefined,
    ref: '≈ 0 mm (−2 a +2 mm, cabeça na horizontal de Frankfurt)',
    status: scale ? (within(len(pgAhead)!, -4, 2) ? 'ok' : 'atencao') : 'info',
    hint: scale && len(pgAhead)! < -4 ? 'Mento retraído.' : undefined,
  });
  return { measures: M, facingRight };
}
