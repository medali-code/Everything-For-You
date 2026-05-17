import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface DashboardStats {
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  totalReclamations: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly BASE_URL = 'http://localhost:5000/api/dashboard';

  constructor(private http: HttpClient) {}

  getSellerStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(this.BASE_URL);
  }
}