// Índices da malha de 478 pontos do MediaPipe Face Landmarker, conferidos numa foto de teste.
// "R" = lado direito do paciente (esquerda da foto); "L" = lado esquerdo do paciente.
import type { Pt } from '../types';

export const LM = {
  forehead: 10,
  foreheadMid: 151,
  glabella: 9,
  nasion: 168,
  noseTip: 1,
  pronasale: 4,
  subnasale: 2,
  philtrum: 164,
  labraleSup: 0,
  stomionSup: 13,
  stomionInf: 14,
  labraleInf: 17,
  chin: 175,
  menton: 152,
  exR: 33,
  enR: 133,
  enL: 362,
  exL: 263,
  pupilR: 468,
  pupilL: 473,
  irisR: [469, 470, 471, 472],
  irisL: [474, 475, 476, 477],
  alarR: 129,
  alarL: 358,
  cheilionR: 61,
  cheilionL: 291,
  innerMouthR: 78,
  innerMouthL: 308,
  zygionR: 234,
  zygionL: 454,
  gonionR: 172,
  gonionL: 397,
  browApexR: 105,
  browApexL: 334,
  browTailR: 70,
  browTailL: 300,
  browHeadR: 107,
  browHeadL: 336,
} as const;

export const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136,
  172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];
export const LIPS_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146];
export const LIPS_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
export const EYE_R = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
export const EYE_L = [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466];
export const BROW_R = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46];
export const BROW_L = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276];
/** base do nariz (narinas), excluída da análise de pele */
export const NOSE_BASE = [129, 98, 97, 2, 326, 327, 358, 4];

export class Landmarks {
  constructor(readonly raw: number[]) {}
  p(i: number): Pt {
    return { x: this.raw[i * 3], y: this.raw[i * 3 + 1] };
  }
  z(i: number): number {
    return this.raw[i * 3 + 2];
  }
  poly(ids: readonly number[]): Pt[] {
    return ids.map((i) => this.p(i));
  }
  get count() {
    return this.raw.length / 3;
  }
}

/** Diâmetro da íris em px (média dos dois olhos) — base da escala em mm (íris ≈ 11,7 mm). */
export function irisDiameterPx(lm: Landmarks): number {
  const d = (ids: readonly number[]) => {
    const [r, t, l, b] = ids.map((i) => lm.p(i));
    return (Math.hypot(r.x - l.x, r.y - l.y) + Math.hypot(t.x - b.x, t.y - b.y)) / 2;
  };
  return (d(LM.irisR) + d(LM.irisL)) / 2;
}

export const IRIS_MM = 11.7;

/** Estimativa de rotação da cabeça (yaw) a partir da malha: 0 = de frente; ±1 = de perfil. */
export function yawRatio(lm: Landmarks): number {
  const nose = lm.p(LM.noseTip);
  const r = lm.p(LM.zygionR);
  const l = lm.p(LM.zygionL);
  const dr = Math.hypot(nose.x - r.x, nose.y - r.y);
  const dl = Math.hypot(nose.x - l.x, nose.y - l.y);
  return (dr - dl) / (dr + dl || 1);
}
