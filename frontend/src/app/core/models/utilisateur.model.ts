export type Role = 'admin' | 'vendeur' | 'client';

export interface Utilisateur {
  id: string;
  nom: string;
  email: string;
  role: Role;
  tel?: string;
  adresse?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  nom: string;
  email: string;
  password: string;
  role: Role;
  tel?: string;
  adresse?: string;
}

export interface AuthResponse {
  token: string;
}