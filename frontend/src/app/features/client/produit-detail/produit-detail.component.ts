import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProduitService } from '../../../core/services/produit.service';
import { Produit, ProductImageItem, CATEGORY_LABELS, CATEGORY_ICONS, TypeCategory } from '../../../core/models/produit.model';
import { PanierService } from '../../../core/services/panier.service';
import { environment } from '../../../../app/environments/environment';

// ── Dictionnaire complet des noms de couleurs ────────────────────────────────
const COLOR_NAMES: Record<string, string> = {
  // Neutres
  '#ffffff': 'Blanc',
  '#f5f0e8': 'Crème',
  '#d4b896': 'Beige',
  '#9c8b7a': 'Taupe',
  '#d0d0d0': 'Gris clair',
  '#888888': 'Gris',
  '#444444': 'Gris foncé',
  '#111111': 'Noir',
  '#000000': 'Noir',
  // Chauds
  '#e53935': 'Rouge',
  '#ff0000': 'Rouge',
  '#ff6b6b': 'Corail',
  '#fa8072': 'Saumon',
  '#ff7043': 'Orange',
  '#ff6600': 'Orange',
  '#d4a24e': 'Ambre',
  '#fdd835': 'Jaune',
  '#ffff00': 'Jaune',
  '#c9a84c': 'Or',
  '#ffd700': 'Or',
  // Froids
  '#81c784': 'Vert clair',
  '#00ff00': 'Vert',
  '#3fa876': 'Vert',
  '#2e7d32': 'Vert foncé',
  '#a8d8b9': 'Menthe',
  '#26c6da': 'Turquoise',
  '#64b5f6': 'Bleu ciel',
  '#1e88e5': 'Bleu',
  '#0000ff': 'Bleu',
  '#1a237e': 'Bleu marine',
  '#000080': 'Bleu marine',
  '#5c6bc0': 'Indigo',
  '#8e24aa': 'Violet',
  '#800080': 'Violet',
  '#ce93d8': 'Lavande',
  '#f8bbd0': 'Rose pâle',
  '#ffc0cb': 'Rose',
  '#e91e63': 'Rose',
  '#7b1a3a': 'Bordeaux',
  // Matières
  '#c68642': 'Caramel',
  '#a52a2a': 'Marron',
  '#5d3a1a': 'Chocolat',
  '#8d9440': 'Kaki',
  // Métal
  '#c0c0c0': 'Argent',
};

@Component({
  selector: 'app-produit-detail',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './produit-detail.component.html',
  styleUrl: './produit-detail.component.css',
})
export class ProduitDetailComponent implements OnInit {
  private route          = inject(ActivatedRoute);
  private router         = inject(Router);
  private produitService = inject(ProduitService);
  panierService          = inject(PanierService);

  readonly uploadsUrl = environment.uploadsUrl;

  produit       = signal<Produit | null>(null);
  loading       = signal(true);
  selectedColor = signal<string | null>(null);
  selectedImage = signal<string | null>(null);
  quantity      = signal(1);
  addedMsg      = signal(false);
  activeTab     = signal<'description' | 'details'>('description');

  // ── Images ────────────────────────────────────────────────────────────────
  allImages = computed(() => {
    const p = this.produit();
    if (!p) return [];
    const imgs: string[] = [];
    if (p.imageUrl) {
      imgs.push(p.imageUrl);
    } else if (p.image) {
      imgs.push(`${this.uploadsUrl}/${p.image}`);
    }
    (p.images ?? []).forEach(img => {
      const filename = typeof img === 'object' ? (img as ProductImageItem).url : img;
      const url = filename.startsWith('http') ? filename : `${this.uploadsUrl}/${filename}`;
      if (!imgs.includes(url)) imgs.push(url);
    });
    return imgs;
  });

  currentImage = computed(() => this.selectedImage() || this.allImages()[0] || null);

  // ── Stock ─────────────────────────────────────────────────────────────────
  stockStatus = computed(() => {
    const s = this.produit()?.stock ?? 0;
    if (s === 0) return { label: 'Rupture de stock', cls: 'out', icon: 'bi-x-circle' };
    if (s <= 5)  return { label: `Plus que ${s} en stock`, cls: 'low', icon: 'bi-exclamation-circle' };
    return { label: 'En stock', cls: 'ok', icon: 'bi-check-circle' };
  });

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/catalogue']); return; }

    this.produitService.getById(id).subscribe({
      next: (data) => {
        this.produit.set(data);
        if (data.couleurs?.length) {
          this.selectedColor.set(data.couleurs[0]);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.router.navigate(['/catalogue']);
      },
    });
  }

  // ── Actions ───────────────────────────────────────────────────────────────
  selectImage(url: string): void  { this.selectedImage.set(url); }
  selectColor(c: string): void    { this.selectedColor.set(c); }

  incrementQty(): void {
    const max = this.produit()?.stock ?? 1;
    if (this.quantity() < max) this.quantity.update(q => q + 1);
  }

  decrementQty(): void {
    if (this.quantity() > 1) this.quantity.update(q => q - 1);
  }

  ajouterAuPanier(): void {
    const p = this.produit();
    if (!p || p.stock === 0) return;
    for (let i = 0; i < this.quantity(); i++) {
      this.panierService.addToCart(p);
    }
    this.addedMsg.set(true);
    setTimeout(() => this.addedMsg.set(false), 3000);
  }

  retourCatalogue(): void { this.router.navigate(['/catalogue']); }

  // ── Helpers ───────────────────────────────────────────────────────────────
  getCategoryLabel(cat: string): string {
    return CATEGORY_LABELS[cat as TypeCategory] ?? cat;
  }

  getCategoryIcon(cat: string): string {
    return CATEGORY_ICONS[cat as TypeCategory] ?? 'bi-tag';
  }

  getColorName(hex: string): string {
    const key = hex.toLowerCase();

    if (COLOR_NAMES[key]) return COLOR_NAMES[key];

    const r1 = parseInt(key.slice(1, 3), 16);
    const g1 = parseInt(key.slice(3, 5), 16);
    const b1 = parseInt(key.slice(5, 7), 16);

    let closestName = key;
    let minDist = Infinity;

    for (const [refHex, refName] of Object.entries(COLOR_NAMES)) {
      const r2 = parseInt(refHex.slice(1, 3), 16);
      const g2 = parseInt(refHex.slice(3, 5), 16);
      const b2 = parseInt(refHex.slice(5, 7), 16);
      const dist = Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
      if (dist < minDist) { minDist = dist; closestName = refName; }
    }

    return minDist < 60 ? closestName : hex;
  }

  isLight(hex: string): boolean {
    if (!hex || hex.length < 7) return false;
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 128;
  }
}