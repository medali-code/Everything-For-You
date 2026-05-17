import {
  Component,
  computed,
  inject,
  HostListener,
  Output,
  EventEmitter,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService }  from '../../../core/services/auth.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css'],
})
export class SidebarComponent {
  private auth = inject(AuthService);

  @Output() toggled = new EventEmitter<boolean>();

  isOpen       = true;
  isMobileOpen = false;

  // Sidebar n'est montée que pour admin et vendeur (voir layout)
  role = computed(() => this.auth.currentUser()?.role ?? '');
  user = computed(() => this.auth.currentUser());

  toggleSidebar(): void {
    this.isOpen = !this.isOpen;
    this.toggled.emit(this.isOpen);
  }

  openMobile():  void { this.isMobileOpen = true;  }
  closeMobile(): void { this.isMobileOpen = false; }

  @HostListener('document:keydown.escape')
  onEsc(): void { this.closeMobile(); }

  getInitials(email: string | null | undefined): string {
    if (!email) return '?';
    const parts = email.split('@')[0].split(/[._-]/);
    return parts.slice(0, 2).map(p => p[0]?.toUpperCase() ?? '').join('');
  }

  logout(): void {
    this.auth.logout();
  }
}