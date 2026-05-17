import { Utilisateur } from './utilisateur.model';

export interface Vendeur extends Utilisateur {
  tel: string;
  adresse: string;
  role: 'vendeur';
}