// Nomeia a região anatômica de uma marcação pelo ponto de referência mais próximo da malha.
import type { Pt } from '../types';
import { LM, Landmarks } from '../face/mesh';
import { FaceFrame, dist } from '../analysis/geometry';

type Anchor = { name: string; ids: number[]; side: 'C' | 'R' | 'L' };

const pair = (name: string, r: number[], l: number[]): Anchor[] => [
  { name, ids: r, side: 'R' },
  { name, ids: l, side: 'L' },
];

const ANCHORS: Anchor[] = [
  { name: 'Testa', ids: [151, 108, 337, 69, 299], side: 'C' },
  { name: 'Glabela', ids: [9, 8], side: 'C' },
  ...pair('Têmpora', [54, 21], [284, 251]),
  ...pair('Cauda da sobrancelha', [70], [300]),
  ...pair('Pés de galinha', [143], [372]),
  ...pair('Olheira / sulco lacrimal', [230, 119], [450, 348]),
  ...pair('Malar / zigoma', [111, 117, 123], [340, 346, 352]),
  ...pair('Maçã do rosto', [101, 50], [330, 280]),
  ...pair('Sulco nasogeniano', [36, 205, 216], [266, 425, 436]),
  ...pair('Bochecha', [147, 187, 213], [376, 411, 433]),
  { name: 'Dorso nasal', ids: [6, 197, 195], side: 'C' },
  { name: 'Ponta do nariz', ids: [4, 1], side: 'C' },
  { name: 'Base nasal / columela', ids: [2, 94], side: 'C' },
  ...pair('Asa nasal', [129], [358]),
  { name: 'Filtro / lábio superior', ids: [164, 0], side: 'C' },
  ...pair('Lábio superior', [37, 39], [267, 269]),
  ...pair('Lábio inferior', [84, 181], [314, 405]),
  { name: 'Lábio inferior', ids: [17], side: 'C' },
  ...pair('Comissura labial', [61], [291]),
  ...pair('Linha de marionete', [43, 106], [273, 335]),
  { name: 'Mento', ids: [152, 175, 199, 200], side: 'C' },
  ...pair('Pré-jowl', [32, 150], [262, 379]),
  ...pair('Corpo da mandíbula', [136], [365]),
  ...pair('Ângulo da mandíbula', [172, 58], [397, 288]),
  ...pair('Masseter', [132], [361]),
];

export const SIDE_LABEL = { R: 'D', L: 'E', C: '' } as const;

export function regionAt(p: Pt, lm: Landmarks | null): { name: string; side: 'C' | 'R' | 'L' } {
  if (!lm) return { name: '', side: 'C' };
  const menton = lm.p(LM.menton);
  const faceH = dist(lm.p(LM.forehead), menton);
  // abaixo do mento = pescoço
  const F = new FaceFrame(lm.p(LM.pupilR), lm.p(LM.pupilL));
  if (F.to(p).y > F.to(menton).y + faceH * 0.04) {
    const x = F.to(p).x - F.to(lm.p(LM.nasion)).x;
    return { name: 'Pescoço / platisma', side: Math.abs(x) < faceH * 0.08 ? 'C' : x < 0 ? 'R' : 'L' };
  }
  let best: Anchor | null = null;
  let bd = Infinity;
  for (const a of ANCHORS) {
    for (const id of a.ids) {
      const d = dist(p, lm.p(id));
      if (d < bd) {
        bd = d;
        best = a;
      }
    }
  }
  if (!best || bd > faceH * 0.2) return { name: '', side: 'C' };
  return { name: best.name, side: best.side };
}

export function regionLabel(r: { name: string; side: 'C' | 'R' | 'L' }): string {
  if (!r.name) return '';
  return r.side === 'C' ? r.name : `${r.name} ${SIDE_LABEL[r.side]}`;
}

/** Linha média para espelhar marcações: vertical do rosto (perpendicular à bipupilar) passando no násio. */
export function midlineOf(lm: Landmarks): [Pt, Pt] {
  const F = new FaceFrame(lm.p(LM.pupilR), lm.p(LM.pupilL));
  const n = F.to(lm.p(LM.nasion));
  return [F.from(n), F.from({ x: n.x, y: n.y + 100 })];
}
