import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { ChatbotComponent } from '../../shared/components/chatbot/chatbot/chatbot.component';
import { AuthService } from '../../core/services/auth.service';
import { ClientNavbarComponent } from '../client/navbar/navbar.component';

@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, SidebarComponent, ChatbotComponent, ClientNavbarComponent],
  templateUrl: './dashboard-shell.component.html',
})
export class DashboardShellComponent {
  private auth = inject(AuthService);
  isClient = computed(() => this.auth.currentUser()?.role === 'client');
}