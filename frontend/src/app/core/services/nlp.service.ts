import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../app/environments/environment';

export interface SentimentResult {
  label: 'positif' | 'negatif' | 'neutre';
  score: number;
}

export interface SummaryResult {
  summary?:      string;
  topProblems?:  string[];
  negativeRate?: number;
  message?:      string;   
}

export interface AiSummaryResult {
  summary: string;
}

@Injectable({ providedIn: 'root' })
export class NlpService {
  private http = inject(HttpClient);
  private BASE = `${environment.apiUrl}/nlp`;

  analyzeSentiment(text: string): Observable<SentimentResult> {
    return this.http.post<SentimentResult>(`${this.BASE}/sentiment`, { text });
  }

  getSummary(productId: string): Observable<SummaryResult> {
    return this.http.get<SummaryResult>(`${this.BASE}/summary/${productId}`);
  }

  /** Résumé IA distilbart (admin) */
  getAiSummary(productId: string): Observable<AiSummaryResult> {
    return this.http.get<AiSummaryResult>(`${this.BASE}/ai-summary/${productId}`);
  }
}