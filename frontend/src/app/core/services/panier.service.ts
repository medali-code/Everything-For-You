import { Injectable, signal, computed, effect } from '@angular/core';
import { Produit } from '../models/produit.model';

export interface CartItem {
  produit: Produit;
  quantite: number;
}

@Injectable({ providedIn: 'root' })
export class PanierService {
  private items = signal<CartItem[]>(this.loadFromStorage());

  cartItems = this.items.asReadonly();

  total = computed(() =>
    this.items().reduce((sum, item) => sum + item.produit.prix * item.quantite, 0)
  );

  totalItems = computed(() =>
    this.items().reduce((sum, item) => sum + item.quantite, 0)
  );

  constructor() {
    effect(() => {
      localStorage.setItem('panier', JSON.stringify(this.items()));
    });
  }

  private loadFromStorage(): CartItem[] {
    try {
      const saved = localStorage.getItem('panier');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  private getId(produit: Produit): string {
    return produit._id ?? produit.id;
  }

  addToCart(produit: Produit, quantite: number = 1): void {
    this.items.update(items => {
      const existing = items.find(i => this.getId(i.produit) === this.getId(produit));
      if (existing) {
        const newQty = Math.min(existing.quantite + quantite, produit.stock);
        return items.map(i =>
          this.getId(i.produit) === this.getId(produit)
            ? { ...i, quantite: newQty }
            : i
        );
      }
      return [...items, { produit, quantite: Math.min(quantite, produit.stock) }];
    });
  }

  removeFromCart(produitId: string): void {
    this.items.update(items =>
      items.filter(i => this.getId(i.produit) !== produitId)
    );
  }

  updateQuantity(produitId: string, quantite: number, stockMax?: number): void {
    if (quantite <= 0) { this.removeFromCart(produitId); return; }
    this.items.update(items =>
      items.map(i => {
        if (this.getId(i.produit) !== produitId) return i;
        const max = stockMax ?? i.produit.stock;
        return { ...i, quantite: Math.min(quantite, max) };
      })
    );
  }

  clearCart(): void {
    this.items.set([]);
    localStorage.removeItem('panier');
  }

  isInCart(produitId: string): boolean {
    return this.items().some(i => this.getId(i.produit) === produitId);
  }

  getQuantiteInCart(produitId: string): number {
    return this.items().find(i => this.getId(i.produit) === produitId)?.quantite ?? 0;
  }
}