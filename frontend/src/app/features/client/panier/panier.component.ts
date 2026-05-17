import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { PanierService } from '../../../core/services/panier.service';
import { CommandeService } from '../../../core/services/commande.service';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../../app/environments/environment';

@Component({
  selector: 'app-panier',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './panier.component.html',
  styleUrl: './panier.component.css',
})
export class PanierComponent {
  panierService         = inject(PanierService);
  private commandeService = inject(CommandeService);
  private authService     = inject(AuthService);
  private router          = inject(Router);

  readonly uploadsUrl = environment.uploadsUrl;

  loading    = signal(false);
  successMsg = signal('');
  errorMsg   = signal('');

  getImageUrl(image?: string, imageUrl?: string): string | null {
    if (imageUrl) return imageUrl;
    if (image)    return `${this.uploadsUrl}/${image}`;
    return null;
  }

  getId(id?: string, _id?: string): string {
    return _id ?? id ?? '';
  }

  passerCommande(): void {
    const items = this.panierService.cartItems();
    if (!items.length) return;

    this.loading.set(true);
    this.errorMsg.set('');
    this.successMsg.set('');

    const payload = {
      produits: items.map(i => ({
        product: i.produit._id ?? i.produit.id,
        qty: i.quantite,
      })),
      adresse:   '',
      telephone: '',
      nom:       this.authService.currentUser()?.nom ?? '',
      montant:   this.panierService.total(),
    };

    this.commandeService.create(payload).subscribe({
      next: () => {
        this.loading.set(false);
        this.panierService.clearCart();
        this.successMsg.set('✅ Commande passée avec succès !');
        setTimeout(() => this.router.navigate(['/app/client/commandes']), 2000);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMsg.set(err.error?.msg || 'Erreur lors de la commande.');
      },
    });
  }
}