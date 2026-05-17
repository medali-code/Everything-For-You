import { Component, OnInit, HostListener, inject, computed } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NavbaarComponent } from '../navbaar/navbaar.component';
import { FooterComponent } from '../footer/footer.component';
import { ClientNavbarComponent } from '../../../features/client/navbar/navbar.component';
import { AuthService } from '../../../core/services/auth.service';
import { ProduitService } from '../../../core/services/produit.service';
import { ReviewService } from '../../../core/services/review.service';
import { Produit, TypeCategory, CATEGORY_LABELS, CATEGORY_ICONS } from '../../../core/models/produit.model';
import { Review } from '../../../core/models/review.model';
import { environment } from '../../../../app/environments/environment';

interface DynamicCategory {
  id: number;
  name: string;
  image: string;
  productCount: number;
  icon: string;
}

interface Product {
  id: number | string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: string;
  isNew?: boolean;
  isSale?: boolean;
  vendeurId?: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CurrencyPipe,
    NavbaarComponent,
    ClientNavbarComponent,
    FooterComponent,
    RouterLink
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {

  private auth           = inject(AuthService);
  private produitService = inject(ProduitService);
  private reviewService  = inject(ReviewService);

  isLoggedIn = computed(() => !!this.auth.currentUser());

  isScrolled   = false;
  currentSlide = 0;
  email        = '';

  loadingCategories = true;
  loadingFeatured   = true;
  loadingArrivals   = true;

  heroSlides = [
    {
      title:       'Nouvelle Collection',
      subtitle:    'Printemps / Été 2026',
      description: 'Découvrez notre nouvelle collection de vêtements tendance pour cette saison.',
      image:       'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1920&q=80',
      cta:         'Découvrir'
    },
    {
      title:       'Style Élégant',
      subtitle:    'Collection Premium',
      description: 'Des pièces intemporelles pour un look sophistiqué au quotidien.',
      image:       'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=1920&q=80',
      cta:         'Explorer'
    }
  ];

  categories:       DynamicCategory[] = [];
  featuredProducts: Product[]         = [];
  newArrivals:      Product[]         = [];
  testimonials:     Review[]          = [];

  private categoryFallbackImages: Record<TypeCategory, string> = {
    mode:         'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=800&q=80',
    electronique: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=800&q=80',
    maison:       'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&q=80',
    beaute:       'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&q=80',
    loisir:       'https://images.unsplash.com/photo-1511882150382-421056c89033?w=800&q=80',
    automobiles:  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=800&q=80',
    informatique: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=800&q=80',
    livre:        'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&q=80',
    sports:       'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&q=80',
    nature:       'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&q=80',
  };

  brands = [
    { name: 'Brand 1', logo: 'ZARA'    },
    { name: 'Brand 2', logo: 'H&M'     },
    { name: 'Brand 3', logo: 'MANGO'   },
    { name: 'Brand 4', logo: 'COS'     },
    { name: 'Brand 5', logo: 'MASSIMO' }
  ];

  features = [
    { icon: 'truck',      title: 'Livraison Gratuite', description: 'Sur toutes les commandes +50€'  },
    { icon: 'refresh',    title: 'Retours Faciles',    description: "30 jours pour changer d'avis"   },
    { icon: 'shield',     title: 'Paiement Sécurisé',  description: 'Transactions 100% sécurisées'   },
    { icon: 'headphones', title: 'Support 24/7',        description: 'Une équipe à votre écoute'      }
  ];

  stars          = [1, 2, 3, 4, 5];
  instagramItems = [1, 2, 3, 4, 5, 6];

  ngOnInit(): void {
    this.startHeroSlider();
    this.loadProducts();
    this.loadReviews();
  }

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    this.isScrolled = window.scrollY > 50;
  }

  startHeroSlider(): void {
    setInterval(() => {
      this.currentSlide = (this.currentSlide + 1) % this.heroSlides.length;
    }, 6000);
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
  }

  private loadProducts(): void {
    this.produitService.getAllPublic().subscribe({
      next: (produits: Produit[]) => {
        const inStock = produits.filter(p => (p.stock ?? 1) > 0);
        this.buildCategories(inStock);
        this.buildFeatured(inStock);
        this.buildArrivals(inStock);
      },
      error: (err) => {
        console.error('[HomeComponent] Erreur chargement produits :', err);
        this.loadingCategories = false;
        this.loadingFeatured   = false;
        this.loadingArrivals   = false;
      }
    });
  }

  private loadReviews(): void {
    this.reviewService.getPublicReviews().subscribe({
      next: (reviews: Review[]) => {
        console.log('Reviews reçues :', reviews);
        this.testimonials = reviews;
      },
      error: (err) => {
        console.error('[HomeComponent] Erreur chargement reviews :', err);
        this.testimonials = [];
      }
    });
  }

  private buildCategories(produits: Produit[]): void {
    const map = new Map<TypeCategory, { count: number; image: string }>();

    produits.forEach(p => {
      const cat = p.category as TypeCategory;
      if (!map.has(cat)) {
        map.set(cat, {
          count: 0,
          image: this.resolveImage(p) || this.categoryFallbackImages[cat]
        });
      }
      map.get(cat)!.count++;
    });

    this.categories = Array.from(map.entries())
      .map(([cat, data], i) => ({
        id:           i + 1,
        name:         CATEGORY_LABELS[cat] ?? cat,
        image:        data.image,
        productCount: data.count,
        icon:         CATEGORY_ICONS[cat]  ?? 'bi-tag'
      }));

    this.loadingCategories = false;
  }

  private buildFeatured(produits: Produit[]): void {
    const vendeurMap = new Map<string, Produit[]>();

    produits.forEach(p => {
      const raw        = (p as any).vendeur;
      const vendeurKey = raw?._id ?? raw ?? p.vendeurId ?? 'unknown';
      if (!vendeurMap.has(vendeurKey)) vendeurMap.set(vendeurKey, []);
      vendeurMap.get(vendeurKey)!.push(p);
    });

    const diversified: Produit[] = [];
    vendeurMap.forEach(vendeurProduits => {
      const shuffled = this.shuffleArray([...vendeurProduits]);
      diversified.push(...shuffled.slice(0, 3));
    });

    this.featuredProducts = this.shuffleArray(diversified)
      .slice(0, 8)
      .map(p => this.toProduct(p));

    this.loadingFeatured = false;
  }

  private buildArrivals(produits: Produit[]): void {
    const seenCategories = new Set<string>();
    const arrivals: Produit[] = [];

    for (const p of produits) {
      if (!seenCategories.has(p.category)) {
        seenCategories.add(p.category);
        arrivals.push(p);
      }
      if (arrivals.length >= 4) break;
    }

    this.newArrivals     = arrivals.map(p => ({ ...this.toProduct(p), isNew: true }));
    this.loadingArrivals = false;
  }

  private shuffleArray<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  private toProduct(p: Produit): Product {
    return {
      id:        p._id ?? p.id,
      name:      p.nom,
      price:     p.prix,
      image:     this.resolveImage(p),
      category:  CATEGORY_LABELS[p.category as TypeCategory] ?? p.category,
      isNew:     false,
      isSale:    false,
      vendeurId: (p as any).vendeur?._id ?? (p as any).vendeur ?? p.vendeurId
    };
  }

  resolveImage(p: Produit): string {
    const uploadsBase = environment.uploadsUrl;

    if (p.images && p.images.length > 0) {
      const first = p.images[0];
      const url   = typeof first === 'string' ? first : (first as any).url;
      if (url) return url.startsWith('http') ? url : `${uploadsBase}/${url}`;
    }

    if (p.image) {
      return p.image.startsWith('http') ? p.image : `${uploadsBase}/${p.image}`;
    }

    return 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=500&q=80';
  }

  addToCart(product: Product): void {
    console.log('Added to cart:', product);
  }

  addToWishlist(product: Product): void {
    console.log('Added to wishlist:', product);
  }

  subscribeNewsletter(): void {
    if (this.email) {
      console.log('Subscribed:', this.email);
      this.email = '';
    }
  }

  getDiscountPercentage(product: Product): number {
    if (product.originalPrice) {
      return Math.round((1 - product.price / product.originalPrice) * 100);
    }
    return 0;
  }
}