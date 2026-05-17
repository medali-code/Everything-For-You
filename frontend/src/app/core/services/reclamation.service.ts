import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Reclamation,
  CreateReclamationDto,
  StatutReclamation,
  SellerReclamationsResponse,
} from '../models/reclamation.model';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReclamationService {
  private http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/reclamations`;

  // ── Client ──────────────────────────────────────────────────────────────────

  /**
   * Créer une nouvelle réclamation.
   * On nettoie le DTO : si type === "generale", on ne transmet pas produitId.
   */
  create(dto: CreateReclamationDto): Observable<Reclamation> {
    const payload: CreateReclamationDto = {
      type:        dto.type,
      description: dto.description.trim(),
      // N'envoyer produitId que si type === produit ET la valeur est non vide
      produitId:   dto.type === 'produit' && dto.produitId ? dto.produitId : undefined,
    };
    return this.http.post<Reclamation>(this.base, payload);
  }

  /** Réclamations du client connecté */
  getMyReclamations(): Observable<Reclamation[]> {
    return this.http.get<Reclamation[]>(`${this.base}/mes-reclamations`);
  }

  // ── Vendeur ─────────────────────────────────────────────────────────────────

  /** Réclamations sur les produits du vendeur connecté */
  getSellerReclamations(): Observable<SellerReclamationsResponse> {
    return this.http.get<SellerReclamationsResponse>(`${this.base}/vendeur`);
  }

  // ── Admin ────────────────────────────────────────────────────────────────────

  /** Toutes les réclamations, avec filtre optionnel par type */
  getAllReclamations(type?: 'generale' | 'produit'): Observable<Reclamation[]> {
    let params = new HttpParams();
    if (type) params = params.set('type', type);
    return this.http.get<Reclamation[]>(`${this.base}/admin`, { params });
  }

  // ── Commun ───────────────────────────────────────────────────────────────────

  /** Mettre à jour le statut (vendeur pour ses produits, admin pour tout) */
  updateStatus(id: string, statut: StatutReclamation): Observable<Reclamation> {
    return this.http.patch<Reclamation>(`${this.base}/${id}/statut`, { statut });
  }

  /** Supprimer une réclamation */
  deleteReclamation(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}