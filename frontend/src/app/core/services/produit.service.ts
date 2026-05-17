import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Produit } from '../models/produit.model';
import { environment } from '../../../app/environments/environment';
import { AuthService } from './auth.service';
import { inject } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ProduitService {
  private readonly BASE = `${environment.apiUrl}/products`;
  private authService   = inject(AuthService);

  constructor(private http: HttpClient) {}

  /** Admin → /all (tous), Vendeur → /my (les siens), Public → / (stock > 0) */
  getAll(): Observable<Produit[]> {
    const role = this.authService.currentUser()?.role;
    if (role === 'admin')   return this.http.get<Produit[]>(`${this.BASE}/all`);
    if (role === 'vendeur') return this.http.get<Produit[]>(`${this.BASE}/my`);
    return this.http.get<Produit[]>(this.BASE);
  }

  // ✅ AJOUT — route publique GET /api/products (stock > 0), utilisée par le client
  // pour afficher la liste des produits dans le select de réclamation
  getAllPublic(): Observable<Produit[]> {
    return this.http.get<Produit[]>(this.BASE);
  }

  getFiltered(params: {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }): Observable<{ total: number; page: number; totalPages: number; products: Produit[] }> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') httpParams = httpParams.set(k, String(v));
    });
    return this.http.get<any>(`${this.BASE}/filter`, { params: httpParams });
  }

  getMesProduits(): Observable<Produit[]> {
    return this.http.get<Produit[]>(`${this.BASE}/my`);
  }

  getByVendeur(_id: string): Observable<Produit[]> {
    return this.getMesProduits();
  }

  getById(id: string): Observable<Produit> {
    return this.http.get<Produit>(`${this.BASE}/${id}`);
  }

  create(formData: FormData): Observable<Produit> {
    return this.http.post<Produit>(this.BASE, formData);
  }

  update(id: string, produit: Partial<Produit> | FormData): Observable<Produit> {
    return this.http.put<Produit>(`${this.BASE}/${id}`, produit);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.BASE}/${id}`);
  }
}