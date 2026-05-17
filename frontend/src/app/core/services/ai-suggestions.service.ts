import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Produit } from '../models/produit.model';
import { environment } from '../../../app/environments/environment';

@Injectable({ providedIn: 'root' })
export class AiSuggestionsService {
  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/ai`;

  /** Produits similaires à un produit donné */
  getSimilar(productId: string): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${this.BASE}/suggestions/${productId}`);
  }

  /** Suggestions personnalisées selon l'historique du client */
  getPersonalized(): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${this.BASE}/suggestions`);
  }
}