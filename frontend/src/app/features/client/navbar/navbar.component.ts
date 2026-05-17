import { Component, computed, inject, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css'],
})
export class ClientNavbarComponent {
  private auth = inject(AuthService);

  user       = computed(() => this.auth.currentUser());
  mobileOpen = false;
  isScrolled = false;

  /** Remplacez par votre PanierService quand disponible :
   *  inject(PanierService).getTotalQuantite()  */
  get cartCount(): number {
    return 0;
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.isScrolled = window.scrollY > 20;
  }

  toggleMobile(): void {
    this.mobileOpen = !this.mobileOpen;
  }

  getInitials(email: string | null | undefined): string {
    if (!email) return '?';
    const parts = email.split('@')[0].split(/[._-]/);
    return parts.slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('');
  }

  logout(): void {
    this.auth.logout();
  }
}