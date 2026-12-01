export type Pt = { x: number; y: number };

export type Sexo = 'F' | 'M' | '';

export interface Patient {
  id: string;
  name: string;
  birth?: string; // AAAA-MM-DD
  sex?: Sexo;
  phone?: string;
  email?: string;
  complaint?: string; // queixa principal
  history?: string; // histórico / alergias / medicamentos
  notes?: string;
  consentData?: string; // data ISO do consentimento de dados (LGPD)
  consentImage?: string; // data ISO da autorização de uso de imagem
  createdAt: number;
  updatedAt: number;
}

export interface Session {
  id: string;
  patientId: string;
  date: string; // AAAA-MM-DD
  title: string;
  notes?: string;
  createdAt: number;
}

export type PoseId =
  | 'frontal'
  | 'perfil-d'
  | 'perfil-e'
  | 'tq-d'
  | 'tq-e'
  | 'sorriso'
  | 'testa'
  | 'franzir'
  | 'olhos'
  | 'bico'
  | 'sorriso-close'
  | 'intraoral';

export interface Calib {
  a: Pt;
  b: Pt;
  mm: number;
}

export interface SkinScores {
  manchas: number;
  vermelhidao: number;
  textura: number;
  poros: number;
  rugas: number;
  geral: number;
  version: number;
}

export interface Photo {
  id: string;
  sessionId: string;
  patientId: string;
  pose: PoseId;
  blob: Blob;
  thumb: Blob;
  w: number;
  h: number;
  createdAt: number;
  /** 478 pontos × (x, y, z) em pixels da imagem; null = rosto não encontrado */
  landmarks?: number[] | null;
  /** pontos ajustados à mão (sobrescrevem os automáticos), por nome */
  points?: Record<string, Pt>;
  calib?: Calib;
  skin?: SkinScores;
}

export type ProductCategory = 'toxina' | 'acido' | 'bioestimulador' | 'fio' | 'skinbooster' | 'outro';
export type ProductUnit = 'U' | 'ml' | 'fio' | 'sessão' | 'frasco';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  unit: ProductUnit;
  pack: number; // quanto vem numa embalagem (100 U, 1 ml, 1 fio…)
  price: number; // valor ao paciente por embalagem, em centavos
}

export interface DentalProc {
  id: string;
  name: string;
  unit: 'dente' | 'arcada' | 'sessão' | 'procedimento';
  price: number; // centavos por unidade
}

export type MarkKind = 'ponto' | 'vetor' | 'area';

export interface Mark {
  id: string;
  kind: MarkKind;
  productId: string;
  qty: number;
  region: string;
  a: Pt;
  b?: Pt; // fim do vetor
  r?: number; // raio da área (px da imagem)
  stage: number; // etapa/sessão do tratamento (1, 2, 3…)
  note?: string;
  pair?: string; // id da marcação espelhada
}

export interface DentalItem {
  id: string;
  procId: string;
  teeth: string; // ex.: "13 a 23"
  qty: number;
  stage: number;
  note?: string;
}

export interface Plan {
  sessionId: string;
  patientId: string;
  photoId?: string;
  marks: Mark[];
  dental: DentalItem[];
  discount: number; // centavos
  notes?: string;
  updatedAt: number;
}

export interface Sim {
  id: string;
  sessionId: string;
  patientId: string;
  photoId: string;
  name: string;
  gw: number;
  gh: number;
  step: number;
  field: Float32Array; // deslocamento (dx, dy) por nó da grade, em px da imagem
  whiten: number; // 0..1
  createdAt: number;
  updatedAt: number;
}

export interface Settings {
  id: 'settings';
  professional: string;
  registry: string;
  clinic: string;
  city: string;
  phone: string;
  accent: string;
  logo?: Blob;
  products: Product[];
  dentalProcs: DentalProc[];
}
