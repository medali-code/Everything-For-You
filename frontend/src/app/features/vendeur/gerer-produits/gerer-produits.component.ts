import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { ProduitService } from '../../../core/services/produit.service';
import { Produit, ProductImageItem, TypeCategory, CATEGORIES, CATEGORY_LABELS } from '../../../core/models/produit.model';
import { environment } from '../../../../app/environments/environment';

export interface PresetColor {
  name: string;
  hex:  string;
}

export const PRESET_COLORS: PresetColor[] = [
  { name: 'Blanc',       hex: '#ffffff' },
  { name: 'Crème',       hex: '#f5f0e8' },
  { name: 'Beige',       hex: '#d4b896' },
  { name: 'Taupe',       hex: '#9c8b7a' },
  { name: 'Gris clair',  hex: '#d0d0d0' },
  { name: 'Gris',        hex: '#888888' },
  { name: 'Gris foncé',  hex: '#444444' },
  { name: 'Noir',        hex: '#111111' },
  { name: 'Rouge',       hex: '#e53935' },
  { name: 'Corail',      hex: '#ff6b6b' },
  { name: 'Saumon',      hex: '#fa8072' },
  { name: 'Orange',      hex: '#ff7043' },
  { name: 'Ambre',       hex: '#d4a24e' },
  { name: 'Jaune',       hex: '#fdd835' },
  { name: 'Or',          hex: '#c9a84c' },
  { name: 'Vert clair',  hex: '#81c784' },
  { name: 'Vert',        hex: '#3fa876' },
  { name: 'Vert foncé',  hex: '#2e7d32' },
  { name: 'Menthe',      hex: '#a8d8b9' },
  { name: 'Turquoise',   hex: '#26c6da' },
  { name: 'Bleu ciel',   hex: '#64b5f6' },
  { name: 'Bleu',        hex: '#1e88e5' },
  { name: 'Bleu marine', hex: '#1a237e' },
  { name: 'Indigo',      hex: '#5c6bc0' },
  { name: 'Violet',      hex: '#8e24aa' },
  { name: 'Lavande',     hex: '#ce93d8' },
  { name: 'Rose pâle',   hex: '#f8bbd0' },
  { name: 'Rose',        hex: '#e91e63' },
  { name: 'Bordeaux',    hex: '#7b1a3a' },
  { name: 'Caramel',     hex: '#c68642' },
  { name: 'Chocolat',    hex: '#5d3a1a' },
  { name: 'Kaki',        hex: '#8d9440' },
];

export interface ProductImage {
  url:        string;
  couleur:    string | null;
  file?:      File;
  isExisting: boolean;
}

@Component({
  selector:    'app-gerer-produits',
  standalone:  true,
  imports:     [CommonModule, ReactiveFormsModule],
  templateUrl: './gerer-produits.component.html',
  styleUrl:    './gerer-produits.component.css',
})
export class GererProduitsComponent implements OnInit {
  private produitService = inject(ProduitService);
  private fb             = inject(FormBuilder);

  readonly uploadsUrl = environment.uploadsUrl;

  produits          = signal<Produit[]>([]);
  loading           = signal(true);
  saving            = signal(false);
  deleting          = signal<string | null>(null);
  selectedProduit   = signal<Produit | null>(null);
  successMsg        = signal('');
  errorMsg          = signal('');
  searchTerm        = signal('');
  showModal         = signal(false);
  showDeleteConfirm = signal<string | null>(null);
  viewMode          = signal<'grid' | 'list'>('grid');
  activeFilter      = signal<'tous' | 'stock' | 'rupture'>('tous');
  activeCategory    = signal<string>('');

  productImages    = signal<ProductImage[]>([]);
  activeImageIndex = signal<number>(0);

  readonly presetColors: PresetColor[] = PRESET_COLORS;
  selectedColors    = signal<string[]>([]);
  customPickerColor = signal<string>('#000000');

  hoveredColors = signal<Map<string, string | null>>(new Map());

  readonly categories     = CATEGORIES;
  readonly categoryLabels = CATEGORY_LABELS;

  form: FormGroup = this.fb.group({
    nom:         ['', Validators.required],
    description: ['', Validators.required],
    prix:        [null, [Validators.required, Validators.min(0)]],
    stock:       [null, [Validators.required, Validators.min(0)]],
    category:    ['', Validators.required],
  });

  filteredProduits = computed(() => {
    let list = this.produits();

    const term = this.searchTerm().toLowerCase();
    if (term) {
      list = list.filter(p =>
        p.nom.toLowerCase().includes(term) ||
        (p.description?.toLowerCase().includes(term) ?? false)
      );
    }

    if (this.activeCategory()) {
      list = list.filter(p => p.category === this.activeCategory());
    }

    switch (this.activeFilter()) {
      case 'stock':   return list.filter(p => p.stock > 0);
      case 'rupture': return list.filter(p => p.stock === 0);
      default:        return list;
    }
  });

  stats = computed(() => ({
    total:   this.produits().length,
    stock:   this.produits().filter(p => p.stock > 0).length,
    rupture: this.produits().filter(p => p.stock === 0).length,
    faible:  this.produits().filter(p => p.stock > 0 && p.stock <= 5).length,
  }));

  ngOnInit(): void { this.loadProduits(); }

  loadProduits(): void {
    this.loading.set(true);
    this.produitService.getMesProduits().subscribe({
      next:  (data) => { this.produits.set(data); this.loading.set(false); },
      error: ()     => { this.loading.set(false); this.errorMsg.set('Erreur de chargement.'); },
    });
  }

  openAdd(): void {
    this.selectedProduit.set(null);
    this.productImages.set([]);
    this.activeImageIndex.set(0);
    this.selectedColors.set([]);
    this.customPickerColor.set('#000000');
    this.form.reset();
    this.errorMsg.set('');
    this.showModal.set(true);
  }

  openEdit(p: Produit): void {
    this.selectedProduit.set(p);
    this.activeImageIndex.set(0);
    this.selectedColors.set(p.couleurs ?? []);
    this.customPickerColor.set('#000000');
    this.errorMsg.set('');

    const imgs: ProductImage[] = [];
    if (Array.isArray(p.images) && p.images.length > 0) {
      p.images.forEach((img) => {
        if (typeof img === 'string') {
          imgs.push({ url: `${this.uploadsUrl}/${img}`, couleur: null, isExisting: true });
        } else {
          const item = img as ProductImageItem;
          imgs.push({ url: `${this.uploadsUrl}/${item.url}`, couleur: item.couleur ?? null, isExisting: true });
        }
      });
    } else if (p.image) {
      imgs.push({ url: `${this.uploadsUrl}/${p.image}`, couleur: null, isExisting: true });
    }

    this.productImages.set(imgs);
    this.form.patchValue({
      nom:         p.nom,
      description: p.description,
      prix:        p.prix,
      stock:       p.stock,
      category:    p.category,
    });
    this.showModal.set(true);
  }

  closeModal(): void {
    this.productImages().forEach(img => {
      if (!img.isExisting && img.url.startsWith('blob:')) {
        URL.revokeObjectURL(img.url);
      }
    });
    this.showModal.set(false);
    this.errorMsg.set('');
  }

  onFilesSelected(event: Event): void {
    const files = Array.from((event.target as HTMLInputElement).files ?? []);
    const newImages: ProductImage[] = [];

    files.forEach(file => {
      if (file.size > 5 * 1024 * 1024) {
        this.errorMsg.set('Une image dépasse la limite de 5 MB.');
        return;
      }
      const url = URL.createObjectURL(file);
      newImages.push({ url, couleur: null, file, isExisting: false });
    });

    this.productImages.update(imgs => [...imgs, ...newImages]);

    if (newImages.length > 0) {
      this.activeImageIndex.set(this.productImages().length - 1);
    }
    (event.target as HTMLInputElement).value = '';
  }

  removeImage(index: number): void {
    const imgs    = this.productImages();
    const removed = imgs[index];

    if (!removed.isExisting && removed.url.startsWith('blob:')) {
      URL.revokeObjectURL(removed.url);
    }

    this.productImages.update(list => list.filter((_, i) => i !== index));

    const newLength = this.productImages().length;
    if (newLength === 0) {
      this.activeImageIndex.set(0);
    } else if (this.activeImageIndex() >= newLength) {
      this.activeImageIndex.set(newLength - 1);
    }
  }

  linkColorToActiveImage(hex: string): void {
    const idx = this.activeImageIndex();
    this.productImages.update(imgs =>
      imgs.map((img, i) => {
        if (i !== idx) return img;
        return { ...img, couleur: img.couleur === hex ? null : hex };
      })
    );
  }

  toggleColor(hex: string): void {
    const current = this.selectedColors();
    if (current.includes(hex)) {
      this.productImages.update(imgs =>
        imgs.map(img => img.couleur === hex ? { ...img, couleur: null } : img)
      );
      this.selectedColors.set(current.filter(c => c !== hex));
    } else {
      this.selectedColors.set([...current, hex]);
    }
  }

  isColorSelected(hex: string): boolean {
    return this.selectedColors().includes(hex);
  }

  removeColor(hex: string): void {
    this.productImages.update(imgs =>
      imgs.map(img => img.couleur === hex ? { ...img, couleur: null } : img)
    );
    this.selectedColors.set(this.selectedColors().filter(c => c !== hex));
  }

  addCustomColor(): void {
    const hex = this.customPickerColor().toLowerCase();
    if (!this.selectedColors().includes(hex)) {
      this.selectedColors.set([...this.selectedColors(), hex]);
    }
  }

  hoverColor(p: Produit, color: string | null): void {
    const map = new Map(this.hoveredColors());
    map.set(p._id ?? p.id, color);
    this.hoveredColors.set(map);
  }

  getDisplayImage(p: Produit): string | null {
    const hovered = this.hoveredColors().get(p._id ?? p.id);
    if (hovered && Array.isArray(p.images) && p.images.length > 0) {
      const match = p.images.find((img) => {
        const c = typeof img === 'object' ? (img as ProductImageItem).couleur : null;
        return c === hovered;
      });
      if (match) {
        const filename = typeof match === 'object' ? (match as ProductImageItem).url : match;
        return `${this.uploadsUrl}/${filename}`;
      }
    }
    return this.getImageUrl(p);
  }

  hasImageForColor(p: Produit, color: string): boolean {
    return this.getProductImages(p).some(img => img.couleur === color);
  }

  isColorLinkedToImage(color: string): boolean {
    return this.productImages().some(img => img.couleur === color);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    this.errorMsg.set('');

    const formData = new FormData();
    formData.append('nom',         this.form.value.nom);
    formData.append('description', this.form.value.description);
    formData.append('prix',        this.form.value.prix);
    formData.append('stock',       this.form.value.stock);
    formData.append('category',    this.form.value.category);

    this.selectedColors().forEach(c => formData.append('couleurs', c));

    const newImgs = this.productImages().filter(img => !img.isExisting && img.file);
    newImgs.forEach(img => {
      formData.append('images',        img.file!);
      formData.append('imageCouleurs', img.couleur ?? '');
    });

    const selected = this.selectedProduit();
    const obs = selected
      ? this.produitService.update(selected._id ?? selected.id, formData)
      : this.produitService.create(formData);

    obs.subscribe({
      next: () => {
        this.productImages().forEach(img => {
          if (!img.isExisting && img.url.startsWith('blob:')) {
            URL.revokeObjectURL(img.url);
          }
        });
        this.saving.set(false);
        this.showModal.set(false);
        this.successMsg.set(selected ? 'Produit modifié avec succès.' : 'Produit créé avec succès.');
        this.loadProduits();
        setTimeout(() => this.successMsg.set(''), 3500);
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMsg.set(err.error?.msg || 'Erreur lors de l\'enregistrement.');
      },
    });
  }

  confirmDelete(id: string): void  { this.showDeleteConfirm.set(id); }
  cancelDelete(): void             { this.showDeleteConfirm.set(null); }

  delete(id: string): void {
    this.deleting.set(id);
    this.showDeleteConfirm.set(null);
    this.produitService.delete(id).subscribe({
      next: () => {
        this.produits.update(list => list.filter(p => (p._id ?? p.id) !== id));
        this.deleting.set(null);
        this.successMsg.set('Produit supprimé.');
        setTimeout(() => this.successMsg.set(''), 3000);
      },
      error: () => {
        this.deleting.set(null);
        this.errorMsg.set('Erreur lors de la suppression.');
      },
    });
  }

  getCategoryLabel(cat: string): string {
    return CATEGORY_LABELS[cat as TypeCategory] ?? cat;
  }

  getImageUrl(p: Produit): string | null {
    if (p.imageUrl) return p.imageUrl;
    if (Array.isArray(p.images) && p.images.length > 0) {
      const first    = p.images[0];
      const filename = typeof first === 'object' ? (first as ProductImageItem).url : first;
      if (filename) return `${this.uploadsUrl}/${filename}`;
    }
    if (p.image) return `${this.uploadsUrl}/${p.image}`;
    return null;
  }

  trackById(_i: number, p: Produit): string {
    return p._id ?? p.id;
  }

  getProductImages(p: Produit): Array<{ url: string; couleur: string | null }> {
    if (Array.isArray(p.images) && p.images.length > 0) {
      return p.images.map((img) => ({
        url:     `${this.uploadsUrl}/${typeof img === 'object' ? (img as ProductImageItem).url : img}`,
        couleur: typeof img === 'object' ? ((img as ProductImageItem).couleur ?? null) : null,
      }));
    }
    if (p.image) return [{ url: `${this.uploadsUrl}/${p.image}`, couleur: null }];
    return [];
  }
}