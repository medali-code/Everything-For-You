import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbaarComponent } from '../navbaar/navbaar.component';
import { FooterComponent } from '../footer/footer.component';
import { ClientNavbarComponent } from '../../../features/client/navbar/navbar.component';
import { AuthService } from '../../../core/services/auth.service';

interface Value {
  icon: string;
  title: string;
  description: string;
}

interface TeamMember {
  name: string;
  role: string;
  initials: string;
  accent: string;
}

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbaarComponent, ClientNavbarComponent, FooterComponent],
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.css']
})
export class AboutComponent {

  private auth = inject(AuthService);
  isLoggedIn = computed(() => !!this.auth.currentUser());

  values: Value[] = [
    { icon: '◈', title: 'Authenticité', description: 'Chaque pièce est sélectionnée avec soin pour refléter une identité stylistique forte et singulière.' },
    { icon: '◇', title: 'Qualité Supérieure', description: 'Nous ne faisons aucun compromis sur les matières, la coupe ou la finition de nos créations.' },
    { icon: '◉', title: 'Durabilité', description: "Des vêtements pensés pour durer, conçus de façon responsable et respectueuse de l'environnement." },
    { icon: '◐', title: 'Inclusion', description: 'La mode est pour tous. Nous célébrons chaque silhouette, chaque style, chaque histoire.' }
  ];

  team: TeamMember[] = [
    { name: 'Amira Bensalem', role: 'Fondatrice & Directrice Créative', initials: 'AB', accent: '#c9a84c' },
    { name: 'Karim Mansouri', role: 'Directeur Artistique', initials: 'KM', accent: '#888' },
    { name: 'Lina Chérif', role: 'Responsable Collections', initials: 'LC', accent: '#c9a84c' },
    { name: 'Yassine Touati', role: 'Styliste Senior', initials: 'YT', accent: '#888' }
  ];

  stats = [
    { value: '2018', label: 'Année de fondation' },
    { value: '12K+', label: 'Clients fidèles' },
    { value: '300+', label: 'Références en boutique' },
    { value: '4.9★', label: 'Note moyenne' }
  ];
}