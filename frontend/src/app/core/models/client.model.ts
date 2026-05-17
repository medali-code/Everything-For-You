import { Utilisateur } from './utilisateur.model';

export interface client extends Utilisateur {
  tel: string;
  role: 'client';
}