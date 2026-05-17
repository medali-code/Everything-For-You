import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CommandeService } from '../../../core/services/commande.service';
import { Commande, StatutCommande } from '../../../core/models/commande.model';

@Component({
  selector: 'app-suivre-commandes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './suivre-commandes.component.html',
  styleUrl: './suivre-commandes.component.css',
})
export class SuivreCommandesComponent implements OnInit {
  private commandeService = inject(CommandeService);

  commandes  = signal<Commande[]>([]);
  loading    = signal(true);
  successMsg = signal('');
  errorMsg   = signal('');

  /** Filtre automatique : masque les annulées */
  activeCommandes = computed(() =>
    this.commandes().filter(c => c.statut !== 'annulee')
  );

  ngOnInit(): void {
    this.commandeService.getCommandesVendeur().subscribe({
      next: (data) => { this.commandes.set(data); this.loading.set(false); },
      error: () => {
        this.errorMsg.set('Impossible de charger les commandes.');
        this.loading.set(false);
      },
    });
  }

  /** Une commande confirmée ne peut plus être modifiée */
  isLocked(statut: string): boolean {
    return statut === 'confirmee';
  }

  /** Transitions autorisées :
   *  en_attente → confirmee | annulee
   *  confirmee  → (verrouillé)
   *  expediee   → livree
   *  livree     → confirmee  (retour client)
   */
  updateStatut(id: string, statut: string): void {
    this.errorMsg.set('');
    this.commandeService.updateStatut(id, statut).subscribe({
      next: (updated) => {
        this.commandes.update(list =>
          list.map(c => (c._id === id || c.id === id)
            ? { ...c, statut: updated.statut }
            : c
          )
        );
        const msgs: Record<string, string> = {
          confirmee: '✓ Commande confirmée.',
          annulee:   '✓ Commande annulée et masquée.',
          livree:    '✓ Commande marquée comme livrée.',
        };
        this.successMsg.set(msgs[statut] ?? '✓ Statut mis à jour.');
        setTimeout(() => this.successMsg.set(''), 3500);
      },
      error: () => this.errorMsg.set('Erreur lors de la mise à jour.'),
    });
  }

  countByStatus(statut: string): number {
    return this.commandes().filter(c => c.statut === statut).length;
  }

  getStatutLabel(statut: string): string {
    const labels: Record<string, string> = {
      en_attente: 'En attente',
      confirmee:  'Confirmée',
      expediee:   'Expédiée',
      livree:     'Livrée',
      annulee:    'Annulée',
    };
    return labels[statut] ?? statut;
  }

  getInitials(c: Commande): string {
    const nom = this.getClientNom(c);
    return nom === '—' ? '?' : nom.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  }

  getClientNom(c: Commande): string {
    if (!c.client) return c.nom || '—';
    if (typeof c.client === 'string') return c.nom || '—';
    return (c.client as any).nom || '—';
  }
}