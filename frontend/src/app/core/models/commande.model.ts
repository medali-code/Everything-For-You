export type StatutCommande =
  | 'en_attente'
  | 'confirmee'
  | 'expediee'
  | 'livree'
  | 'annulee';

export interface LigneCommande {
  product?: {
    _id: string;
    nom: string;
    prix: number;
    image?: string;
    imageUrl?: string;
  };
  qty: number;
  quantite?: number;
  prixUnitaire?: number;
}

export interface Commande {
  _id?: string;
  id: string;
  client?: string | { nom: string; email: string };
  produits?: LigneCommande[];
  lignes?: LigneCommande[];
  adresse?: string;
  telephone?: string;
  nom?: string;
  montant: number;
  nbr_produit?: number;
  date?: Date | string;
  createdAt?: Date | string;
  statut: StatutCommande;
}

export interface CreateCommandePayload {
  produits: { product: string; qty: number }[];
  adresse: string;
  telephone: string;
  nom: string;
  montant: number;
}