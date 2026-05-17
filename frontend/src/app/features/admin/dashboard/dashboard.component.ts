import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { UtilisateurService } from '../../../core/services/utilisateur.service';
import { ProduitService }     from '../../../core/services/produit.service';
import { CommandeService }    from '../../../core/services/commande.service';
import { ReclamationService } from '../../../core/services/reclamation.service';

interface AdminStats {
  users:        number;
  produits:     number;
  commandes:    number;
  reclamations: number;
}

@Component({
  selector:     'app-admin-dashboard',
  standalone:   true,
  imports:      [CommonModule],
  templateUrl:  './dashboard.component.html'
})
export class AdminDashboardComponent implements OnInit {

  private utilisateurService = inject(UtilisateurService);
  private produitService     = inject(ProduitService);
  private commandeService    = inject(CommandeService);
  private reclamationService = inject(ReclamationService);

  stats   = signal<AdminStats>({ users: 0, produits: 0, commandes: 0, reclamations: 0 });
  loading = signal(true);
  erreur  = signal('');

  ngOnInit(): void {
    // ✅ forkJoin — attend que les 4 appels soient terminés avant de mettre à jour
    forkJoin({
      users:        this.utilisateurService.getAll(),
      produits:     this.produitService.getAll(),
      commandes:    this.commandeService.getAll(),
      reclamations: this.reclamationService.getAllReclamations(), // ✅ nom correct
    }).subscribe({
      next: ({ users, produits, commandes, reclamations }) => {
        this.stats.set({
          users:        users.length,
          produits:     produits.length,
          commandes:    commandes.length,
          reclamations: reclamations.length,            // ✅ compteur réel
        });
        this.loading.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de charger les statistiques.');
        this.loading.set(false);
      }
    });
  }
}