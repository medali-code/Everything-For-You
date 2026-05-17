export interface Review {
  _id: string;
  nom?: string;
  email: string;
  message: string;
  rating: number;        // 1 → 5
  statut: 'en_attente' | 'accepte' | 'refuse';
  source: 'guest' | 'client';
  createdAt: string;
}

export interface CreateReviewRequest {
  nom?: string;
  email: string;
  message: string;
  rating: number;
}