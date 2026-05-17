import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReviewService } from '../../../core/services/review.service';
import { Review } from '../../../core/models/review.model';

type FilterStatut = 'tous' | 'en_attente' | 'accepte' | 'refuse';

@Component({
  selector: 'admin-gerer-avis',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './gerer-avis.component.html',
  styleUrl: './gerer-avis.component.css'
})
export class GererAvisComponent implements OnInit {

  reviews: Review[]          = [];
  filtered: Review[]         = [];
  activeFilter: FilterStatut = 'tous';
  loading  = true;
  error    = '';

  readonly stars = [1, 2, 3, 4, 5];

  filters: { label: string; value: FilterStatut }[] = [
    { label: 'Tous',       value: 'tous'       },
    { label: 'En attente', value: 'en_attente' },
    { label: 'Acceptés',   value: 'accepte'    },
    { label: 'Refusés',    value: 'refuse'     }
  ];

  constructor(private reviewService: ReviewService) {}

  ngOnInit() { this.load(); }

  load() {
    this.loading = true;
    this.reviewService.getAllReviews().subscribe({
      next: (data) => {
        this.reviews  = data;
        this.applyFilter();
        this.loading  = false;
      },
      error: (err) => {
        this.error   = err?.error?.msg || 'Erreur de chargement.';
        this.loading = false;
      }
    });
  }

  setFilter(f: FilterStatut) {
    this.activeFilter = f;
    this.applyFilter();
  }

  applyFilter() {
    this.filtered = this.activeFilter === 'tous'
      ? [...this.reviews]
      : this.reviews.filter(r => r.statut === this.activeFilter);
  }

  // ── Règles métier ─────────────────────────────────────────────────────────
  // en_attente : peut accepter, refuser, supprimer
  // accepte    : peut seulement supprimer
  // refuse     : aucune action possible (ni statut, ni suppression)

  canAccept(r: Review):  boolean { return r.statut === 'en_attente'; }
  canRefuse(r: Review):  boolean { return r.statut === 'en_attente'; }
  canPending(r: Review): boolean { return false; } // jamais disponible
  canDelete(r: Review):  boolean { return r.statut !== 'refuse'; }

  accept(r: Review) {
    if (!this.canAccept(r)) return;
    this.changeStatut(r, 'accepte');
  }

  refuse(r: Review) {
    if (!this.canRefuse(r)) return;
    this.changeStatut(r, 'refuse');
  }

  delete(review: Review) {
    if (!this.canDelete(review)) return;
    if (!confirm('Supprimer cet avis définitivement ?')) return;
    this.reviewService.deleteReview(review._id).subscribe({
      next: () => {
        this.reviews = this.reviews.filter(r => r._id !== review._id);
        this.applyFilter();
      },
      error: (err) => alert(err?.error?.msg || 'Erreur.')
    });
  }

  changeStatut(review: Review, statut: 'accepte' | 'refuse' | 'en_attente') {
    this.reviewService.updateStatut(review._id, statut).subscribe({
      next: (updated) => {
        const idx = this.reviews.findIndex(r => r._id === review._id);
        if (idx !== -1) this.reviews[idx] = updated;
        this.applyFilter();
      },
      error: (err) => alert(err?.error?.msg || 'Erreur.')
    });
  }

  // ── Utilitaires ───────────────────────────────────────────────────────────

  count(statut: FilterStatut): number {
    return statut === 'tous'
      ? this.reviews.length
      : this.reviews.filter(r => r.statut === statut).length;
  }

  avgRating(): string {
    if (!this.reviews.length) return '—';
    const avg = this.reviews.reduce((s, r) => s + r.rating, 0) / this.reviews.length;
    return avg.toFixed(1);
  }

  starFill(star: number, rating: number): 'full' | 'empty' {
    return star <= rating ? 'full' : 'empty';
  }

  formatDate(d: string): string {
    return new Date(d).toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  }

  initials(nom: string | undefined, email: string): string {
    return (nom ?? email).charAt(0).toUpperCase();
  }

  displayName(r: Review): string {
    return r.nom || r.email.split('@')[0];
  }
}