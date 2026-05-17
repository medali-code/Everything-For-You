import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ReclamationService } from '../../../core/services/reclamation.service';

import {
  Reclamation,
  StatutReclamation,
  STATUT_CONFIG,
  TRANSITIONS,
  canTransition,
  isTerminal,
} from '../../../core/models/reclamation.model';

@Component({
  selector: 'app-reclamation-vendeur',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation.component.html',
  styleUrls: ['./reclamation.component.css'],
})
export class ReclamationComponent implements OnInit {

  private svc = inject(ReclamationService);

  // ─────────────────────────────────────────
  // STATE
  // ─────────────────────────────────────────

  reclamations = signal<Reclamation[]>([]);
  loading      = signal(true);

  successMsg   = signal('');
  errorMsg     = signal('');

  updatingId   = signal<string | null>(null);
  selectedId   = signal<string | null>(null);

  filterStatut = signal<StatutReclamation | 'tous'>('tous');
  searchQuery  = signal('');

  // ─────────────────────────────────────────
  // COMPUTED
  // ─────────────────────────────────────────

  stats = computed(() => {

    const list = this.reclamations();

    return {
      total: list.length,

      attente: list.filter(r => r.statut === 'en attente').length,

      enCours: list.filter(r => r.statut === 'en cours').length,

      resolues: list.filter(r => r.statut === 'resolue').length,

      rejetees: list.filter(r => r.statut === 'rejetee').length,
    };
  });

  filtered = computed(() => {

    let list = this.reclamations()
      .filter(r => r.statut !== 'rejetee');

    const statut = this.filterStatut();
    const query  = this.searchQuery().toLowerCase().trim();

    if (statut !== 'tous') {
      list = list.filter(r => r.statut === statut);
    }

    if (query) {

      list = list.filter(r => {

        const description = r.description?.toLowerCase() ?? '';
        const clientNom   = r.client?.nom?.toLowerCase() ?? '';
        const produitNom  = r.produit?.nom?.toLowerCase() ?? '';

        return (
          description.includes(query) ||
          clientNom.includes(query) ||
          produitNom.includes(query)
        );
      });
    }

    return list;
  });

  selected = computed(() =>
    this.reclamations().find(
      r => this.getFullId(r) === this.selectedId()
    ) ?? null
  );

  readonly statuts: {
    value: StatutReclamation | 'tous';
    label: string;
  }[] = [
    { value: 'tous',       label: 'Tous' },
    { value: 'en attente', label: 'En attente' },
    { value: 'en cours',   label: 'En cours' },
    { value: 'resolue',    label: 'Résolues' },
  ];

  // ─────────────────────────────────────────
  // WORKFLOW
  // ─────────────────────────────────────────

  getAllowedTransitions(r: Reclamation): StatutReclamation[] {
    return TRANSITIONS[this.getStatut(r)] ?? [];
  }

  isTerminalStatut(r: Reclamation): boolean {
    return isTerminal(this.getStatut(r));
  }

  canGoTo(r: Reclamation, to: StatutReclamation): boolean {
    return canTransition(this.getStatut(r), to);
  }

  // ─────────────────────────────────────────
  // LIFECYCLE
  // ─────────────────────────────────────────

  ngOnInit(): void {

    this.svc.getSellerReclamations().subscribe({

      next: ({ produit }) => {

        this.reclamations.set(produit);
        this.loading.set(false);
      },

      error: () => {

        this.loading.set(false);

        this.showError(
          'Impossible de charger les réclamations.'
        );
      },
    });
  }

  // ─────────────────────────────────────────
  // ACTIONS
  // ─────────────────────────────────────────

  updateStatut(
    id: string,
    statut: string,
    currentStatut?: StatutReclamation
  ): void {

    if (!id) return;

    const reclamation = this.reclamations()
      .find(r => this.getFullId(r) === id);

    if (!reclamation) return;

    const statutActuel =
      currentStatut ?? this.getStatut(reclamation);

    const nouveauStatut =
      statut as StatutReclamation;

    if (!canTransition(statutActuel, nouveauStatut)) {

      this.showError(
        `Transition non autorisée : ${statutActuel} -> ${nouveauStatut}`
      );

      return;
    }

    this.updatingId.set(id);

    this.clearMessages();

    this.svc.updateStatus(id, nouveauStatut).subscribe({

      next: (updated) => {

        this.reclamations.update(list =>
          list.map(r =>
            (r._id === id || r.id === id)
              ? { ...r, statut: updated.statut }
              : r
          )
        );

        this.updatingId.set(null);

        // fermer panneau si rejetée
        if (
          updated.statut === 'rejetee' &&
          this.selectedId() === id
        ) {
          this.selectedId.set(null);
        }

        this.showSuccess(
          'Statut mis à jour avec succès.'
        );
      },

      error: () => {

        this.updatingId.set(null);

        this.showError(
          'Erreur lors de la mise à jour du statut.'
        );
      },
    });
  }

  openDetail(r: Reclamation): void {
    this.selectedId.set(this.getFullId(r));
  }

  closeDetail(): void {
    this.selectedId.set(null);
  }

  setFilter(v: StatutReclamation | 'tous'): void {
    this.filterStatut.set(v);
  }

  onSearch(event: Event): void {

    const value =
      (event.target as HTMLInputElement)?.value ?? '';

    this.searchQuery.set(value);
  }

  // ─────────────────────────────────────────
  // HELPERS
  // ─────────────────────────────────────────

  getId(r: Reclamation): string {
    return (r._id || r.id || '').slice(0, 8);
  }

  getFullId(r: Reclamation): string {
    return r._id || r.id || '';
  }

  getStatut(r: Reclamation): StatutReclamation {
    return r.statut ?? 'en attente';
  }

  getStatutConfig(r: Reclamation) {
    return (
      STATUT_CONFIG[this.getStatut(r)] ??
      STATUT_CONFIG['en attente']
    );
  }

  getDate(r: Reclamation) {
    return r.createdAt || null;
  }

  isUpdating(r: Reclamation): boolean {
    return this.updatingId() === this.getFullId(r);
  }

  getTransitionsAutorisees(
    statut: StatutReclamation
  ): StatutReclamation[] {

    return TRANSITIONS[statut] ?? [];
  }

  peutChanger(statut: StatutReclamation): boolean {
    return !isTerminal(statut);
  }

  // ─────────────────────────────────────────
  // ALERTS
  // ─────────────────────────────────────────

  private showSuccess(msg: string): void {

    this.successMsg.set(msg);

    setTimeout(() => {
      this.successMsg.set('');
    }, 4000);
  }

  private showError(msg: string): void {

    this.errorMsg.set(msg);

    setTimeout(() => {
      this.errorMsg.set('');
    }, 6000);
  }

  private clearMessages(): void {

    this.successMsg.set('');
    this.errorMsg.set('');
  }
}