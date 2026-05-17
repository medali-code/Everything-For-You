import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CommandeService } from '../../../core/services/commande.service';
import { Commande, StatutCommande } from '../../../core/models/commande.model';

@Component({
  selector: 'app-commandes',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './commandes.component.html',
  styleUrl: './commandes.component.css',
})
export class CommandesComponent implements OnInit {
  commandes            = signal<Commande[]>([]);
  filtreActif          = signal<string>('tous');
  commandeSelectionnee = signal<Commande | null>(null);
  loading              = signal(true);
  erreur               = signal('');

  // ✅ Exclure les commandes annulées de l'affichage
  commandesVisibles = computed(() =>
    this.commandes().filter(c => c.statut !== 'annulee')
  );

  commandesFiltrees = computed(() => {
    const filtre = this.filtreActif();
    if (filtre === 'tous') return this.commandesVisibles();
    return this.commandesVisibles().filter(c => c.statut === filtre);
  });

  readonly filtres = [
    { label: 'Toutes',     value: 'tous' },
    { label: 'En attente', value: 'en_attente' },
    { label: 'Confirmée',  value: 'confirmee' },
    { label: 'Expédiée',   value: 'expediee' },
    { label: 'Livrée',     value: 'livree' },
    // ✅ Filtre "Annulée" supprimé
  ];

  constructor(private commandeService: CommandeService) {}

  ngOnInit(): void {
    this.commandeService.getMesCommandes().subscribe({
      next: (data) => { this.commandes.set(data); this.loading.set(false); },
      error: () => {
        this.erreur.set('Impossible de charger vos commandes.');
        this.loading.set(false);
      },
    });
  }

  compterParStatut(statut: string): number {
    // ✅ Compter uniquement parmi les commandes visibles (non annulées)
    return this.commandesVisibles().filter(c => c.statut === statut).length;
  }

  voirDetails(commande: Commande): void {
    if (!commande.lignes?.length && !commande.produits?.length) {
      this.commandeService.getById(commande.id).subscribe({
        next: (detail) => this.commandeSelectionnee.set(detail),
        error: () => this.commandeSelectionnee.set(commande),
      });
    } else {
      this.commandeSelectionnee.set(commande);
    }
  }

  fermerDetails(): void {
    this.commandeSelectionnee.set(null);
  }

  annuler(id: string): void {
    if (!confirm('Voulez-vous vraiment annuler cette commande ?')) return;
    this.commandeService.updateStatut(id, 'annulee').subscribe({
      next: (updated) => {
        this.commandes.update(list => list.map(c => c.id === id ? updated : c));
        // ✅ Fermer le modal car la commande va disparaître de la liste
        if (this.commandeSelectionnee()?.id === id) {
          this.commandeSelectionnee.set(null);
        }
      },
      error: () => this.erreur.set('Erreur lors de l\'annulation.'),
    });
  }

  // ✅ Uniquement en_attente peut être annulée (confirmee ne peut plus revenir en arrière)
  peutAnnuler(statut: StatutCommande): boolean {
    return statut === 'en_attente';
  }

  getStatutLabel(statut: StatutCommande | string): string {
    const labels: Record<string, string> = {
      en_attente: 'En attente',
      confirmee:  'Confirmée',
      expediee:   'Expédiée',
      livree:     'Livrée',
      annulee:    'Annulée',
    };
    return labels[statut] ?? statut;
  }

  getStatutClass(statut: StatutCommande | string): string {
    const classes: Record<string, string> = {
      en_attente: 'statut-attente',
      confirmee:  'statut-confirmee',
      expediee:   'statut-expediee',
      livree:     'statut-livree',
      annulee:    'statut-annulee',
    };
    return classes[statut] ?? '';
  }

  getDate(c: Commande): Date | string | null {
    return c.date || c.createdAt || null;
  }
}