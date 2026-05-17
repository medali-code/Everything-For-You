import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { adminGuard } from './core/guards/admin.guard';
import { vendeurGuard } from './core/guards/vendeur.guard';
import { clientGuard } from './core/guards/client.guard';
import { alreadyAuthGuard } from './core/guards/already-auth.guard';

export const routes: Routes = [
 {
  path: '',
  loadComponent: () => import('./shared/components/home/home.component')
    .then(m => m.HomeComponent)
},

  {
    path: 'a-propos',
    loadComponent: () => import('./shared/components/about/about.component')
      .then(m => m.AboutComponent)
  },

  {
    path: 'contact',
    loadComponent: () => import('./shared/components/contact/contact.component')
      .then(m => m.ContactComponent)
  },

  {
    path: 'auth',
    children: [
    {
      path: 'login',
      canActivate: [alreadyAuthGuard], 
      loadComponent: () => import('./features/auth/login/login.component')
        .then(m => m.LoginComponent)
    },
    {
      path: 'register',
      canActivate: [alreadyAuthGuard], 
      loadComponent: () => import('./features/auth/register/register.component')
        .then(m => m.RegisterComponent)
    },

    {
    path: 'forgot-password',
     loadComponent: () => import('./features/auth/forgot-password/forgot-password.component')
       .then(m => m.ForgotPasswordComponent)
   },
    { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },

  {
    path: 'app',
    loadComponent: () => import('./features/dashboard-shell/dashboard-shell.component')
      .then(m => m.DashboardShellComponent),
    canActivate: [authGuard],
    children: [

      // Admin routes
      {
        path: 'admin',
        canActivate: [adminGuard],
        children: [
          { path: 'dashboard',         loadComponent: () => import('./features/admin/dashboard/dashboard.component').then(m => m.AdminDashboardComponent) },
          { path: 'utilisateurs',      loadComponent: () => import('./features/admin/gerer-utilisateurs/gerer-utilisateurs.component').then(m => m.GererUtilisateursComponent) },
          { path: 'create-admin',      loadComponent: () => import('./features/admin/create-admin/create-admin.component').then(m => m.CreateAdminComponent) },
          { path: 'product-admin',     loadComponent: () => import('./features/admin/product/product.component').then(m => m.ProductComponent) },
          { path: 'commandes-admin',   loadComponent: () => import('./features/admin/commandes/commandes.component').then(m => m.CommandesComponent) },
          { path: 'reclamation-admin', loadComponent: () => import('./features/admin/reclamation/reclamation.component').then(m => m.ReclamationComponent) },
          { path: 'avis', loadComponent: () => import('./features/admin/gerer-avis/gerer-avis.component').then(m => m.GererAvisComponent) },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },

      // Vendeur routes
      {
        path: 'vendeur',
        canActivate: [vendeurGuard],
        children: [
          { path: 'dashboard',    loadComponent: () => import('./features/vendeur/dashboard/dashboard.component').then(m => m.DashboardComponent) },
          { path: 'produits',     loadComponent: () => import('./features/vendeur/gerer-produits/gerer-produits.component').then(m => m.GererProduitsComponent) },
          { path: 'commandes',    loadComponent: () => import('./features/vendeur/suivre-commandes/suivre-commandes.component').then(m => m.SuivreCommandesComponent) },
          { path: 'reclamations', loadComponent: () => import('./features/vendeur/reclamation/reclamation.component').then(m => m.ReclamationComponent) },
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
        ]
      },

      // Client routes
      {
        path: 'client',
        canActivate: [clientGuard],
        children: [
          { path: 'catalogue',    loadComponent: () => import('./features/client/catalogue/catalogue.component').then(m => m.CatalogueComponent) },
          { path: 'catalogue/:id',loadComponent: () => import('./features/client/produit-detail/produit-detail.component').then(m => m.ProduitDetailComponent) },
          { path: 'panier',       loadComponent: () => import('./features/client/panier/panier.component').then(m => m.PanierComponent) },
          { path: 'commandes',    loadComponent: () => import('./features/client/commandes/commandes.component').then(m => m.CommandesComponent) },
          { path: 'reclamations', loadComponent: () => import('./features/client/reclamations/reclamations.component').then(m => m.ReclamationsComponent) },
          { path: 'avis', loadComponent: () => import('./features/client/avis/avis.component').then(m => m.AvisComponent) },
          { path: '', redirectTo: 'catalogue', pathMatch: 'full' }
        ]
      }

    ]
  },

  { path: '**', redirectTo: '' }
];