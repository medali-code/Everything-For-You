import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ProduitService } from '../../../core/services/produit.service';
import { Produit, TypeCategory, CATEGORIES, CATEGORY_LABELS } from '../../../core/models/produit.model';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-product-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './product.component.html',
  styleUrls: ['./product.component.css'],
})
export class ProductComponent implements OnInit {
  private fb = inject(FormBuilder);
  private produitService = inject(ProduitService);

  // ── State ────────────────────────────────────────────────────────────────
  products = signal<Produit[]>([]);
  loading  = signal(false);
  error    = signal<string | null>(null);

  // Filtres
  searchQuery      = signal('');
  selectedCategory = signal<TypeCategory | ''>('');
  sortOrder        = signal<'asc' | 'desc'>('desc');

  // Modal
  modalMode       = signal<'create' | 'edit' | 'delete' | null>(null);
  selectedProduct = signal<Produit | null>(null);
  formLoading     = signal(false);
  formError       = signal<string | null>(null);
  previewUrl      = signal<string | null>(null);
  selectedFile: File | null = null;

  // Pagination
  currentPage  = signal(1);
  itemsPerPage = 10;

  // ── Constants ─────────────────────────────────────────────────────────────
  readonly CATEGORIES      = CATEGORIES;
  readonly CATEGORY_LABELS = CATEGORY_LABELS;
  readonly imageBase       = `${environment.apiUrl.replace('/api', '')}/uploads/`;

  // ✅ Placeholder SVG inline — aucun fichier requis
  readonly placeholder = `data:image/svg+xml,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
      <rect width="40" height="40" fill="#f3f4f6" rx="4"/>
      <rect x="12" y="10" width="16" height="13" rx="2" fill="#d1d5db"/>
      <circle cx="15" cy="14" r="2" fill="#9ca3af"/>
      <path d="M10 28l7-7 4 4 3-3 6 6" fill="#e5e7eb"/>
    </svg>
  `)}`;

  // ── Form ──────────────────────────────────────────────────────────────────
  form: FormGroup = this.fb.group({
    nom:         ['', [Validators.required, Validators.minLength(2)]],
    description: [''],
    prix:        [null, [Validators.required, Validators.min(0)]],
    stock:       [null, [Validators.required, Validators.min(0)]],
    category:    ['', Validators.required],
  });

  // ── Computed ──────────────────────────────────────────────────────────────
  filteredProducts = computed(() => {
    let list = [...this.products()];
    const q = this.searchQuery().toLowerCase().trim();
    if (q) list = list.filter(p => p.nom.toLowerCase().includes(q));
    const cat = this.selectedCategory();
    if (cat) list = list.filter(p => p.category === cat);
    list.sort((a, b) =>
      this.sortOrder() === 'asc' ? a.prix - b.prix : b.prix - a.prix
    );
    return list;
  });

  paginatedProducts = computed(() => {
    const start = (this.currentPage() - 1) * this.itemsPerPage;
    return this.filteredProducts().slice(start, start + this.itemsPerPage);
  });

  totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredProducts().length / this.itemsPerPage))
  );

  stats = computed(() => {
    const list = this.products();
    return {
      total:   list.length,
      enStock: list.filter(p => p.stock > 0).length,
      rupture: list.filter(p => p.stock === 0).length,
      avgPrix: list.length ? list.reduce((s, p) => s + p.prix, 0) / list.length : 0,
    };
  });

  // ── Lifecycle ─────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.error.set(null);
    this.produitService.getAll().subscribe({
      next: (data) => { this.products.set(data); this.loading.set(false); },
      error: (e)    => { this.error.set(e.message ?? 'Erreur serveur'); this.loading.set(false); },
    });
  }

  // ── Filtres ───────────────────────────────────────────────────────────────
  onSearch(value: string): void {
    this.searchQuery.set(value);
    this.currentPage.set(1);
  }

  onCategory(value: TypeCategory | ''): void {
    this.selectedCategory.set(value);
    this.currentPage.set(1);
  }

  toggleSort(): void {
    this.sortOrder.update(v => v === 'asc' ? 'desc' : 'asc');
  }

  // ── Modal ─────────────────────────────────────────────────────────────────
  openCreate(): void {
    this.form.reset();
    this.previewUrl.set(null);
    this.selectedFile = null;
    this.formError.set(null);
    this.selectedProduct.set(null);
    this.modalMode.set('create');
  }

  openEdit(p: Produit): void {
    this.selectedProduct.set(p);
    this.form.patchValue({
      nom: p.nom, description: p.description,
      prix: p.prix, stock: p.stock, category: p.category,
    });
    this.previewUrl.set(p.imageUrl ?? (p.image ? this.imageBase + p.image : null));
    this.selectedFile = null;
    this.formError.set(null);
    this.modalMode.set('edit');
  }

  openDelete(p: Produit): void {
    this.selectedProduct.set(p);
    this.modalMode.set('delete');
  }

  closeModal(): void {
    this.modalMode.set(null);
    this.selectedProduct.set(null);
    this.formError.set(null);
    this.previewUrl.set(null);
    this.selectedFile = null;
  }

  // ── Image ─────────────────────────────────────────────────────────────────
  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = () => this.previewUrl.set(reader.result as string);
    reader.readAsDataURL(file);
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.formLoading.set(true);
    this.formError.set(null);

    const fd = new FormData();
    const v = this.form.value;
    fd.append('nom',         v.nom);
    fd.append('description', v.description ?? '');
    fd.append('prix',        String(v.prix));
    fd.append('stock',       String(v.stock));
    fd.append('category',    v.category);
    if (this.selectedFile) fd.append('image', this.selectedFile);

    const mode = this.modalMode();

    if (mode === 'create') {
      this.produitService.create(fd).subscribe({
        next: (p) => {
          this.products.update(list => [p, ...list]);
          this.formLoading.set(false);
          this.closeModal();
        },
        error: (e) => { this.formError.set(e.error?.msg ?? 'Erreur création'); this.formLoading.set(false); },
      });
    } else if (mode === 'edit') {
      const id = this.selectedProduct()!._id ?? this.selectedProduct()!.id;
      this.produitService.update(id!, fd).subscribe({
        next: (updated) => {
          this.products.update(list => list.map(p => (p._id === updated._id ? updated : p)));
          this.formLoading.set(false);
          this.closeModal();
        },
        error: (e) => { this.formError.set(e.error?.msg ?? 'Erreur mise à jour'); this.formLoading.set(false); },
      });
    }
  }

  confirmDelete(): void {
    const p = this.selectedProduct();
    if (!p) return;
    this.formLoading.set(true);
    const id = p._id ?? p.id;
    this.produitService.delete(id!).subscribe({
      next: () => {
        this.products.update(list => list.filter(x => x._id !== id));
        this.formLoading.set(false);
        this.closeModal();
      },
      error: (e) => { this.formError.set(e.error?.msg ?? 'Erreur suppression'); this.formLoading.set(false); },
    });
  }

  // ── Pagination ────────────────────────────────────────────────────────────
  goToPage(p: number): void {
    if (p >= 1 && p <= this.totalPages()) this.currentPage.set(p);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages() }, (_, i) => i + 1);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  getImageUrl(p: Produit): string {
    return p.imageUrl ?? (p.image ? this.imageBase + p.image : this.placeholder);
  }

  getStockClass(stock: number): string {
    if (stock === 0) return 'badge-rupture';
    if (stock <= 5)  return 'badge-low';
    return 'badge-ok';
  }

  trackById(_: number, p: Produit): string {
    return p._id ?? p.id;
  }

  isInvalid(field: string): boolean {
    const ctrl = this.form.get(field);
    return !!(ctrl?.invalid && ctrl?.touched);
  }
}