import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProduitService } from '../../../core/services/produit.service';
import { Produit, TypeCategory, CATEGORIES, CATEGORY_LABELS, CATEGORY_ICONS } from '../../../core/models/produit.model';
import { PanierService } from '../../../core/services/panier.service';
import { environment } from '../../../../app/environments/environment';
import { CategoryCountPipe } from '../../../core/pipes/category-count.pipe';

@Component({
  selector: 'app-catalogue',
  standalone: true,
  imports: [CommonModule, FormsModule, CategoryCountPipe],
  templateUrl: './catalogue.component.html',
  styleUrl: './catalogue.component.css',
})
export class CatalogueComponent implements OnInit {
  private produitService = inject(ProduitService);
  private router         = inject(Router);
  panierService          = inject(PanierService);

  readonly uploadsUrl = environment.uploadsUrl;

  produits         = signal<Produit[]>([]);
  loading          = signal(true);
  searchTerm       = signal('');
  selectedCategory = signal<TypeCategory | ''>('');
  sortOption       = signal('');
  addedMsg         = signal('');
  viewMode         = signal<'grid' | 'list'>('grid');

  readonly categories    = CATEGORIES;
  readonly categoryIcons = CATEGORY_ICONS;

  filteredProduits = computed(() =>
    this.produits().filter(p => {
      const term = this.searchTerm().toLowerCase();
      const matchSearch =
        p.nom.toLowerCase().includes(term) ||
        (p.description?.toLowerCase().includes(term) ?? false);
      const matchCat = this.selectedCategory()
        ? p.category === this.selectedCategory()
        : true;
      return matchSearch && matchCat;
    })
  );

  sortedProduits = computed(() => {
    const list = [...this.filteredProduits()];
    switch (this.sortOption()) {
      case 'prix_asc':  return list.sort((a, b) => a.prix - b.prix);
      case 'prix_desc': return list.sort((a, b) => b.prix - a.prix);
      case 'nom':       return list.sort((a, b) => a.nom.localeCompare(b.nom));
      default:          return list;
    }
  });

  ngOnInit(): void {
    this.produitService.getAll().subscribe({
      next: (data) => { this.produits.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  trackById(_index: number, p: Produit): string {
    return p._id ?? p.id;
  }

  getId(p: Produit): string {
    return p._id ?? p.id;
  }

  voirDetail(p: Produit): void {
    this.router.navigate(['/app/client/catalogue', p._id || p.id]);
  }

  ajouterAuPanier(p: Produit, event: Event): void {
    event.stopPropagation();
    const inCart = this.panierService.getQuantiteInCart(this.getId(p));
    if (inCart >= p.stock) {
      this.addedMsg.set(`⚠️ Stock maximum atteint pour "${p.nom}"`);
      setTimeout(() => this.addedMsg.set(''), 3000);
      return;
    }
    this.panierService.addToCart(p);
    this.addedMsg.set(`✅ "${p.nom}" ajouté au panier !`);
    setTimeout(() => this.addedMsg.set(''), 3000);
  }

  getCategoryLabel(cat: string): string {
    return CATEGORY_LABELS[cat as TypeCategory] ?? cat;
  }

  getCategoryIcon(cat: string): string {
    return CATEGORY_ICONS[cat as TypeCategory] ?? 'bi-tag';
  }

  getImageUrl(p: Produit): string | null {
    if (p.imageUrl) return p.imageUrl;
    if (p.image)    return `${this.uploadsUrl}/${p.image}`;
    return null;
  }

  onImgError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    const placeholder = img.parentElement?.querySelector('.product-img-placeholder') as HTMLElement;
    if (placeholder) placeholder.style.display = 'flex';
  }
}