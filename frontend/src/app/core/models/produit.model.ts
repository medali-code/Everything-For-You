export type TypeCategory =
  | 'electronique'
  | 'mode'
  | 'maison'
  | 'beaute'
  | 'loisir'
  | 'automobiles'
  | 'informatique'
  | 'livre'
  | 'sports'
  | 'nature';

export interface ProductImageItem {
  url: string;
  couleur?: string | null;
}

export interface Produit {
  _id?: string;
  id: string;
  nom: string;
  description: string;
  prix: number;
  stock: number;
  category: TypeCategory;
  image?: string;
  imageUrl?: string;
  images?: (string | ProductImageItem)[];
  couleurs?: string[];
  vendeurId?: string;
}

export const CATEGORIES: TypeCategory[] = [
  'electronique', 'mode', 'maison', 'beaute', 'loisir',
  'automobiles', 'informatique', 'livre', 'sports', 'nature'
];

export const CATEGORY_LABELS: Record<TypeCategory, string> = {
  electronique:  'Électronique',
  mode:          'Mode',
  maison:        'Maison',
  beaute:        'Beauté',
  loisir:        'Loisir',
  automobiles:   'Automobiles',
  informatique:  'Informatique',
  livre:         'Livres',
  sports:        'Sports',
  nature:        'Nature',
};

export const CATEGORY_ICONS: Record<TypeCategory, string> = {
  electronique:  'bi-cpu',
  mode:          'bi-bag',
  maison:        'bi-house',
  beaute:        'bi-stars',
  loisir:        'bi-controller',
  automobiles:   'bi-car-front',
  informatique:  'bi-laptop',
  livre:         'bi-book',
  sports:        'bi-trophy',
  nature:        'bi-tree',
};