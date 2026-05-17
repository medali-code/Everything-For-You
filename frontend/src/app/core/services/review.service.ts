import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Review, CreateReviewRequest } from '../models/review.model';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private base = 'http://localhost:5000/api/reviews';

  constructor(private http: HttpClient) {}

  private authHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return token
      ? new HttpHeaders({ Authorization: `Bearer ${token}` })
      : new HttpHeaders();
  }

  createReview(data: CreateReviewRequest): Observable<Review> {
    return this.http.post<Review>(this.base, data, {
      headers: this.authHeaders()
    });
  }

  getPublicReviews(): Observable<Review[]> {
    return this.http.get<Review[]>(`${this.base}/public`);
  }

  getAllReviews(): Observable<Review[]> {
    return this.http.get<Review[]>(this.base, {
      headers: this.authHeaders()
    });
  }

  updateStatut(id: string, statut: 'accepte' | 'refuse' | 'en_attente'): Observable<Review> {
    return this.http.patch<Review>(
      `${this.base}/${id}/statut`,
      { statut },
      { headers: this.authHeaders() }
    );
  }

  deleteReview(id: string): Observable<{ msg: string }> {
    return this.http.delete<{ msg: string }>(`${this.base}/${id}`, {
      headers: this.authHeaders()
    });
  }
}