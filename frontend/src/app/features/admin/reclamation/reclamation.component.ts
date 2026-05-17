import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReclamationService } from '../../../core/services/reclamation.service';
import {
  Reclamation, StatutReclamation, TypeReclamation,
  STATUT_CONFIG, TRANSITIONS, canTransition, isTerminal,
} from '../../../core/models/reclamation.model';

@Component({
  selector: 'app-admin-reclamations',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reclamation.component.html',
  styleUrl: './reclamation.component.css',
})
export class ReclamationComponent implements OnInit {
  private svc = inject(ReclamationService);

  // ── State ──────────────────────────────────────────────
  reclamations  = signal<Reclamation[]>([]);
  loading       = signal(true);
  successMsg    = signal('');
  errorMsg      = signal('');
  updatingId    = signal<string | null>(null);
  deletingId    = signal<string | null>(null);
  selectedId    = signal<string | null>(null);
  filterStatut  = signal<StatutReclamation | 'tous'>('tous');
  filterType    = signal<TypeReclamation | 'tous'>('tous');
  searchQuery   = signal('');

  // ── Computed ───────────────────────────────────────────
  filtered = computed(() => {
    let list = this.reclamations();
    const fs = this.filterStatut();
    const ft = this.filterType();
    const q  = this.searchQuery().toLowerCase().trim();

    if (fs !== 'tous') list = list.filter(r => r.statut === fs);
    if (ft !== 'tous') list = list.filter(r => r.type === ft);
    if (q) list = list.filter(r =>
      r.description.toLowerCase().includes(q) ||
      r.client?.nom?.toLowerCase().includes(q) ||
      r.client?.email?.toLowerCase().includes(q) ||
      r.produit?.nom?.toLowerCase().includes(q)
    );
    return list;
  });

  selected = computed(() =>
    this.reclamations().find(r => this.getFullId(r) === this.selectedId()) ?? null
  );

  stats = computed(() => {
    const list = this.reclamations();
    return {
      total:     list.length,
      attente:   list.filter(r => r.statut === 'en attente').length,
      enCours:   list.filter(r => r.statut === 'en cours').length,
      resolues:  list.filter(r => r.statut === 'resolue').length,
      rejetees:  list.filter(r => r.statut === 'rejetee').length,
      generales: list.filter(r => r.type === 'generale').length,
      produits:  list.filter(r => r.type === 'produit').length,
    };
  });

  readonly statuts: { value: StatutReclamation | 'tous'; label: string }[] = [
    { value: 'tous',       label: 'Tous les statuts' },
    { value: 'en attente', label: 'En attente'        },
    { value: 'en cours',   label: 'En cours'          },
    { value: 'resolue',    label: 'Résolues'          },
    { value: 'rejetee',    label: 'Rejetées'          },
  ];

  readonly types: { value: TypeReclamation | 'tous'; label: string }[] = [
    { value: 'tous',     label: 'Tous les types' },
    { value: 'generale', label: 'Générales'      },
    { value: 'produit',  label: 'Produits'       },
  ];

  // ── Lifecycle ──────────────────────────────────────────
  ngOnInit(): void { this.load(); }

  private load(): void {
    this.loading.set(true);
    this.svc.getAllReclamations().subscribe({
      next:  (data) => { this.reclamations.set(data); this.loading.set(false); },
      error: ()     => { this.showError('Impossible de charger les réclamations.'); this.loading.set(false); },
    });
  }

  // ── Workflow helpers (exposés au template) ─────────────
  /** Transitions autorisées depuis le statut actuel */
  getAllowedTransitions(r: Reclamation): StatutReclamation[] {
    return TRANSITIONS[this.getStatut(r)] ?? [];
  }

  /** True si le statut est terminal (aucune action possible) */
  isTerminalStatut(r: Reclamation): boolean {
    return isTerminal(this.getStatut(r));
  }

  /** True si la transition vers `to` est autorisée depuis le statut actuel */
  canGoTo(r: Reclamation, to: StatutReclamation): boolean {
    return canTransition(this.getStatut(r), to);
  }

  // ── Actions ────────────────────────────────────────────
  updateStatut(id: string, statut: string, currentStatut: StatutReclamation): void {
    if (!id) return;

    // Guard front-end : évite les appels inutiles
    if (!canTransition(currentStatut, statut as StatutReclamation)) return;

    this.updatingId.set(id);
    this.clearMessages();

    this.svc.updateStatus(id, statut as StatutReclamation).subscribe({
      next: (updated) => {
        this.patch(id, { statut: updated.statut });
        this.updatingId.set(null);
        this.showSuccess('Statut mis à jour.');
      },
      error: (err) => {
        this.updatingId.set(null);
        const msg = err?.error?.message ?? 'Erreur lors de la mise à jour.';
        this.showError(msg);
      },
    });
  }

  confirmDelete(r: Reclamation): void {
    if (!confirm('Supprimer définitivement cette réclamation ?')) return;
    const id = this.getFullId(r);
    this.deletingId.set(id);

    this.svc.deleteReclamation(id).subscribe({
      next: () => {
        this.reclamations.update(list => list.filter(x => this.getFullId(x) !== id));
        this.deletingId.set(null);
        if (this.selectedId() === id) this.selectedId.set(null);
        this.showSuccess('Réclamation supprimée.');
      },
      error: () => { this.deletingId.set(null); this.showError('Impossible de supprimer.'); },
    });
  }

  openDetail(r: Reclamation): void  { this.selectedId.set(this.getFullId(r)); }
  closeDetail(): void               { this.selectedId.set(null); }
  setFilterStatut(v: StatutReclamation | 'tous'): void { this.filterStatut.set(v); }
  setFilterType(v: TypeReclamation | 'tous'): void     { this.filterType.set(v); }
  onSearch(e: Event): void { this.searchQuery.set((e.target as HTMLInputElement).value); }

  // ── Helpers ────────────────────────────────────────────
  getId(r: Reclamation): string      { return (r._id || r.id || '').slice(0, 8); }
  getFullId(r: Reclamation): string  { return r._id || r.id || ''; }
  getStatut(r: Reclamation): StatutReclamation { return r.statut ?? 'en attente'; }
  getStatutConfig(r: Reclamation)    { return STATUT_CONFIG[this.getStatut(r)] ?? STATUT_CONFIG['en attente']; }
  getDate(r: Reclamation)            { return r.createdAt || null; }
  isUpdating(r: Reclamation): boolean  { return this.updatingId() === this.getFullId(r); }
  isDeleting(r: Reclamation): boolean  { return this.deletingId() === this.getFullId(r); }

  private patch(id: string, changes: Partial<Reclamation>): void {
    this.reclamations.update(list =>
      list.map(r => (r._id === id || r.id === id) ? { ...r, ...changes } : r)
    );
  }

  private showSuccess(msg: string): void {
    this.successMsg.set(msg);
    setTimeout(() => this.successMsg.set(''), 4000);
  }
  private showError(msg: string): void {
    this.errorMsg.set(msg);
    setTimeout(() => this.errorMsg.set(''), 6000);
  }
  private clearMessages(): void { this.successMsg.set(''); this.errorMsg.set(''); }
}