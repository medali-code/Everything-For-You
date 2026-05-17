import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Commande, CreateCommandePayload } from '../models/commande.model';
import { environment } from '../../../app/environments/environment';

@Injectable({ providedIn: 'root' })
export class CommandeService {
  private readonly BASE = `${environment.apiUrl}/orders`;

  constructor(private http: HttpClient) {}

  // ✅ Normalise _id → id pour chaque commande
  private normalize(c: any): Commande {
    return {
      ...c,
      id: c.id ?? c._id,
      // ✅ Normalise lignes ou produits
      lignes: c.lignes ?? c.produits ?? [],
    };
  }

  getAll(): Observable<Commande[]> {
    return this.http.get<any[]>(`${this.BASE}/all`).pipe(
      map(data => data.map(c => this.normalize(c)))
    );
  }

  getById(id: string): Observable<Commande> {
    return this.http.get<any>(`${this.BASE}/${id}`).pipe(
      map(c => this.normalize(c))
    );
  }

  getMesCommandes(): Observable<Commande[]> {
    return this.http.get<any[]>(`${this.BASE}/my`).pipe(
      map(data => data.map(c => this.normalize(c)))
    );
  }

  getCommandesVendeur(): Observable<Commande[]> {
    return this.http.get<any[]>(`${this.BASE}/seller`).pipe(
      map(data => data.map(c => this.normalize(c)))
    );
  }

  create(payload: CreateCommandePayload): Observable<Commande> {
    return this.http.post<any>(this.BASE, payload).pipe(
      map(c => this.normalize(c))
    );
  }

  updateStatut(id: string, statut: string): Observable<Commande> {
    return this.http.patch<any>(`${this.BASE}/${id}/status`, { statut }).pipe(
      map(c => this.normalize(c))
    );
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.BASE}/${id}`);
  }
}