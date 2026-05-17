import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommandeService } from '../../../core/services/commande.service';
import { Commande, StatutCommande } from '../../../core/models/commande.model';

@Component({
  selector: 'app-commandes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './commandes.component.html',
  styleUrl: './commandes.component.css',
})
export class CommandesComponent implements OnInit {
  commandes: Commande[] = [];
  filteredCommandes: Commande[] = [];
  selectedCommande: Commande | null = null;
  isLoading = true;
  searchQuery = '';
  filterStatut: string = 'tous';

  readonly statuts: { value: string; label: string }[] = [
    { value: 'tous',       label: 'Tous'       },
    { value: 'en_attente', label: 'En attente'  },
    { value: 'confirmee',  label: 'Confirmée'   },
    { value: 'expediee',   label: 'Expédiée'    },
    { value: 'livree',     label: 'Livrée'      },
  ];

  readonly statutOptions: { value: StatutCommande; label: string }[] = [
    { value: 'en_attente', label: 'En attente' },
    { value: 'confirmee',  label: 'Confirmée'  },
    { value: 'expediee',   label: 'Expédiée'   },
    { value: 'livree',     label: 'Livrée'     },
    { value: 'annulee',    label: 'Annulée'    },
  ];

  constructor(private commandeService: CommandeService) {}

  ngOnInit(): void {
    this.loadCommandes();
  }

  loadCommandes(): void {
    this.isLoading = true;
    this.commandeService.getAll().subscribe({
      next: (data) => {
        this.commandes = data;
        this.applyFilters();
        this.isLoading = false;
      },
      error: () => (this.isLoading = false),
    });
  }

  applyFilters(): void {
    let result = this.commandes.filter(c => c.statut !== 'annulee');

    if (this.filterStatut !== 'tous') {
      result = result.filter(c => c.statut === this.filterStatut);
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(c =>
        c.id?.toLowerCase().includes(q) ||
        c.nom?.toLowerCase().includes(q) ||
        (typeof c.client === 'object' && c.client?.nom?.toLowerCase().includes(q))
      );
    }

    this.filteredCommandes = [...result];
  }

  openDetail(commande: Commande): void {
    this.selectedCommande = { ...commande };
  }

  closeDetail(): void {
    this.selectedCommande = null;
  }

  // ✅ Statuts verrouillés : aucune modification possible
  readonly STATUTS_VERROUILLES: StatutCommande[] = ['annulee', 'confirmee', 'livree'];

  isStatutVerrouille(statut: string): boolean {
    return this.STATUTS_VERROUILLES.includes(statut as StatutCommande);
  }

  changeStatut(commande: Commande, nouveauStatut: string): void {
    if (!commande.id || !nouveauStatut) return;

    // ✅ Bloquer si le statut actuel est verrouillé — rollback immédiat
    const commandeOriginale = this.commandes.find(c => c.id === commande.id);
    const statutPrecedent = commandeOriginale?.statut ?? commande.statut;

    if (this.isStatutVerrouille(statutPrecedent)) {
      // Remettre la valeur d'origine dans commandes[] et dans le select
      this.commandes = this.commandes.map(c =>
        c.id === commande.id ? { ...c, statut: statutPrecedent } : c
      );
      if (this.selectedCommande?.id === commande.id) {
        this.selectedCommande = { ...this.selectedCommande, statut: statutPrecedent };
      }
      this.applyFilters();
      return;
    }

    const statutCible = nouveauStatut as StatutCommande;

    // 1. Mettre à jour dans commandes[]
    this.commandes = this.commandes.map(c =>
      c.id === commande.id ? { ...c, statut: statutCible } : c
    );

    // 2. Mettre à jour le modal si ouvert
    if (this.selectedCommande?.id === commande.id) {
      if (statutCible === 'annulee') {
        this.selectedCommande = null;
      } else {
        this.selectedCommande = { ...this.selectedCommande, statut: statutCible };
      }
    }

    // 3. Rafraîchir le tableau affiché
    this.applyFilters();

    // 4. Appel API en arrière-plan pour persister
    this.commandeService.updateStatut(commande.id, nouveauStatut).subscribe({
      next: (updated) => {
        // ✅ Confirmer avec la vraie valeur du serveur
        const statutFinal = updated?.statut ?? statutCible;

        this.commandes = this.commandes.map(c =>
          c.id === commande.id ? { ...c, statut: statutFinal } : c
        );

        if (this.selectedCommande?.id === commande.id) {
          if (statutFinal === 'annulee') {
            this.selectedCommande = null;
          } else {
            this.selectedCommande = { ...this.selectedCommande, statut: statutFinal };
          }
        }

        this.applyFilters();
      },
      error: () => {
        // ✅ Rollback fiable avec le vrai statut précédent
        this.commandes = this.commandes.map(c =>
          c.id === commande.id ? { ...c, statut: statutPrecedent } : c
        );

        if (this.selectedCommande?.id === commande.id) {
          this.selectedCommande = { ...this.selectedCommande, statut: statutPrecedent };
        }

        this.applyFilters();
      }
    });
  }

  clientNom(commande: Commande): string {
    if (!commande.client) return commande.nom || '—';
    if (typeof commande.client === 'object') return commande.client.nom;
    return commande.nom || '—';
  }

  clientEmail(commande: Commande): string {
    if (typeof commande.client === 'object') return commande.client.email;
    return '—';
  }

  get stats() {
    return {
      total:     this.commandes.length,
      enAttente: this.commandes.filter(c => c.statut === 'en_attente').length,
      confirmee: this.commandes.filter(c => c.statut === 'confirmee').length,
      livree:    this.commandes.filter(c => c.statut === 'livree').length,
      revenue:   this.commandes
        .filter(c => c.statut !== 'annulee')
        .reduce((sum, c) => sum + (c.montant || 0), 0),
    };
  }

  trackById(_: number, item: Commande): string {
    return item.id;
  }
}