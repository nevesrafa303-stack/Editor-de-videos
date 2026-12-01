import type { DentalProc, Product, ProductCategory, Settings } from '../types';

// Catálogo inicial. Valores zerados de propósito: a Dra preenche os dela em Configurações.
const P = (id: string, name: string, category: ProductCategory, unit: Product['unit'], pack: number): Product => ({
  id,
  name,
  category,
  unit,
  pack,
  price: 0,
});

export const DEFAULT_PRODUCTS: Product[] = [
  P('toxina', 'Toxina botulínica', 'toxina', 'U', 100),
  P('ah-labial', 'Ácido hialurônico — lábios', 'acido', 'ml', 1),
  P('ah-estrutural', 'Ácido hialurônico — estrutural (mento, mandíbula, malar)', 'acido', 'ml', 1),
  P('ah-suave', 'Ácido hialurônico — suave (olheira, sulcos)', 'acido', 'ml', 1),
  P('ah-nariz', 'Ácido hialurônico — rinomodelação', 'acido', 'ml', 1),
  P('bio-pla', 'Bioestimulador — ácido poli-L-lático', 'bioestimulador', 'frasco', 1),
  P('bio-caha', 'Bioestimulador — hidroxiapatita de cálcio', 'bioestimulador', 'ml', 1.5),
  P('fio-pdo', 'Fios de PDO', 'fio', 'fio', 1),
  P('skinbooster', 'Skinbooster', 'skinbooster', 'ml', 1),
  P('enzima', 'Enzima / lipólise (papada)', 'outro', 'sessão', 1),
];

const D = (id: string, name: string, unit: DentalProc['unit']): DentalProc => ({ id, name, unit, price: 0 });

export const DEFAULT_DENTAL: DentalProc[] = [
  D('clareamento', 'Clareamento dental', 'arcada'),
  D('lentes', 'Lentes de contato dental (cerâmica)', 'dente'),
  D('facetas-resina', 'Facetas em resina', 'dente'),
  D('gengivoplastia', 'Gengivoplastia', 'procedimento'),
  D('toxina-gengival', 'Toxina para sorriso gengival', 'procedimento'),
  D('restauracao', 'Restauração estética', 'dente'),
  D('implante', 'Implante dentário', 'dente'),
  D('coroa', 'Coroa / prótese', 'dente'),
  D('ortodontia', 'Alinhadores / ortodontia', 'procedimento'),
  D('profilaxia', 'Profilaxia / limpeza', 'sessão'),
  D('bruxismo', 'Toxina para bruxismo (masseter)', 'procedimento'),
];

export function defaultSettings(): Settings {
  return {
    id: 'settings',
    professional: 'Dra. Consuelo',
    registry: '',
    clinic: '',
    city: '',
    phone: '',
    accent: '#c9a27e',
    products: DEFAULT_PRODUCTS.map((p) => ({ ...p })),
    dentalProcs: DEFAULT_DENTAL.map((p) => ({ ...p })),
  };
}

export const CATEGORY_LABEL: Record<ProductCategory, string> = {
  toxina: 'Toxina',
  acido: 'Ácido hialurônico',
  bioestimulador: 'Bioestimulador',
  fio: 'Fios',
  skinbooster: 'Skinbooster',
  outro: 'Outro',
};

export const CATEGORY_COLOR: Record<ProductCategory, string> = {
  toxina: '#5aa9ff',
  acido: '#f08bb0',
  bioestimulador: '#7bd88f',
  fio: '#b48cff',
  skinbooster: '#ffd166',
  outro: '#9aa4b2',
};
