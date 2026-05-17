export type StatutReclamation = 'en attente' | 'en cours' | 'resolue' | 'rejetee';
export type TypeReclamation   = 'generale' | 'produit';

export const TRANSITIONS: Record<StatutReclamation, StatutReclamation[]> = {
  'en attente': ['en cours', 'resolue', 'rejetee'],
  'en cours':   ['resolue', 'rejetee'],
  'resolue':    [],   
  'rejetee':    [],   
};

export function canTransition(from: StatutReclamation, to: StatutReclamation): boolean {
  return TRANSITIONS[from].includes(to);
}

export function isTerminal(statut: StatutReclamation): boolean {
  return TRANSITIONS[statut].length === 0;
}

export interface ReclamationProduit {
  _id:    string;
  nom:    string;
  image?: string;
}

export interface ReclamationClient {
  nom:   string;
  email: string;
}

export interface Reclamation {
  _id?:          string;
  id?:           string;
  type:          TypeReclamation;
  client?:       ReclamationClient;
  produit?:      ReclamationProduit | null;
  description:   string;
  statut:        StatutReclamation;
  reponseAdmin?: string | null;
  categories?:   string[];
  sentiment?:    'positif' | 'negatif' | 'neutre';
  score?:        number;
  createdAt?:    string | Date;
  updatedAt?:    string | Date;
}

export interface CreateReclamationDto {
  type:        TypeReclamation;
  description: string;
  produitId?:  string | null;
}

export interface SellerReclamationsResponse {
  produit:   Reclamation[];
  generales: Reclamation[];
}

export interface StatutConfig {
  label:       string;
  color:       string;   
  icon:        string;   
  terminal:    boolean;  
}

export const STATUT_CONFIG: Record<StatutReclamation, StatutConfig> = {
  'en attente': { label: 'En attente', color: 'warning', icon: 'bi-hourglass-split',   terminal: false },
  'en cours':   { label: 'En cours',   color: 'info',    icon: 'bi-arrow-repeat',       terminal: false },
  'resolue':    { label: 'Résolue',    color: 'success', icon: 'bi-check-circle-fill',  terminal: true  },
  'rejetee':    { label: 'Rejetée',    color: 'danger',  icon: 'bi-x-circle-fill',      terminal: true  },
};