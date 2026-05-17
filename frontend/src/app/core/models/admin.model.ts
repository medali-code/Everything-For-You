import { Utilisateur } from './utilisateur.model';

export interface admin extends Utilisateur {
  role: 'admin';
}