import type { PoseId } from './types';

export interface PoseInfo {
  id: PoseId;
  label: string;
  group: 'Análise' | 'Expressões' | 'Odontologia';
  tip: string;
  detect: boolean; // roda a malha facial
  profile?: 'right' | 'left';
}

// "Perfil direito" = aparece o lado direito do rosto (nariz apontando para a direita da foto).
export const POSES: PoseInfo[] = [
  { id: 'frontal', label: 'Frontal neutra', group: 'Análise', tip: 'Olhar no horizonte, lábios relaxados e fechados, cabelo preso, sem óculos.', detect: true },
  { id: 'perfil-d', label: 'Perfil direito', group: 'Análise', tip: 'Corpo de lado, olhar no horizonte, orelha visível.', detect: true, profile: 'right' },
  { id: 'perfil-e', label: 'Perfil esquerdo', group: 'Análise', tip: 'Corpo de lado, olhar no horizonte, orelha visível.', detect: true, profile: 'left' },
  { id: 'tq-d', label: '¾ direito (45°)', group: 'Análise', tip: 'Gire 45°, ponta do nariz alinhada à bochecha.', detect: true },
  { id: 'tq-e', label: '¾ esquerdo (45°)', group: 'Análise', tip: 'Gire 45°, ponta do nariz alinhada à bochecha.', detect: true },
  { id: 'sorriso', label: 'Sorriso amplo', group: 'Expressões', tip: 'Sorriso espontâneo, mostrando os dentes.', detect: true },
  { id: 'testa', label: 'Elevar sobrancelhas', group: 'Expressões', tip: 'Levante as sobrancelhas ao máximo (rugas da testa).', detect: true },
  { id: 'franzir', label: 'Franzir (bravo)', group: 'Expressões', tip: 'Franza a testa como se estivesse bravo (glabela).', detect: true },
  { id: 'olhos', label: 'Apertar os olhos', group: 'Expressões', tip: 'Sorria apertando os olhos (pés de galinha).', detect: true },
  { id: 'bico', label: 'Bico', group: 'Expressões', tip: 'Faça bico (código de barras e mento).', detect: true },
  { id: 'sorriso-close', label: 'Sorriso aproximado', group: 'Odontologia', tip: 'Só a boca, de frente, sorriso amplo.', detect: true },
  { id: 'intraoral', label: 'Intraoral (afastador)', group: 'Odontologia', tip: 'Arcadas em oclusão com afastador labial.', detect: false },
];

export const POSE = Object.fromEntries(POSES.map((p) => [p.id, p])) as Record<PoseId, PoseInfo>;
