import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbaarComponent } from '../navbaar/navbaar.component';
import { FooterComponent }  from '../footer/footer.component';
import { ReviewService }    from '../../../core/services/review.service';

interface ContactInfo { icon: string; label: string; value: string; sub?: string; }
interface SocialLink  { name: string; handle: string; icon: string; }

@Component({
  selector: 'guest-contact',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbaarComponent,FooterComponent],
  templateUrl: './contact.component.html',
  styleUrls: ['./contact.component.css']
})
export class ContactComponent {

  formData = { nom: '', email: '', sujet: '', message: '' };
  rating   = 0;       // étoile sélectionnée
  hovered  = 0;       // étoile survolée
  submitted = false;
  loading   = false;
  error     = '';

  sujets = [
    'Commande & livraison',
    'Retour & échange',
    'Produit & disponibilité',
    'Partenariat',
    'Autre'
  ];

  contactInfos: ContactInfo[] = [
    { icon: '✦', label: 'Adresse',   value: '12 Rue de la Mode, Tunis', sub: 'Tunisie, 1002' },
    { icon: '◎', label: 'Téléphone', value: '+216 71 000 000',           sub: 'Lun – Sam · 9h – 18h' },
    { icon: '◈', label: 'Email',     value: 'contact@everythingforyou.tn', sub: 'Réponse sous 24h' }
  ];

  socials: SocialLink[] = [
    { name: 'Instagram', handle: '@everythingforyou.tn', icon: 'IG' },
    { name: 'Facebook',  handle: 'Everything For You',   icon: 'FB' },
    { name: 'TikTok',    handle: '@efytn',               icon: 'TK' }
  ];

  constructor(private reviewService: ReviewService) {}

  setRating(star: number)   { this.rating  = star; }
  setHovered(star: number)  { this.hovered = star; }
  clearHovered()            { this.hovered = 0; }

  starState(star: number): 'full' | 'empty' {
    const active = this.hovered || this.rating;
    return star <= active ? 'full' : 'empty';
  }

  onSubmit() {
    if (!this.formData.nom || !this.formData.email || !this.formData.message) return;
    if (!this.rating) { this.error = 'Veuillez attribuer une note.'; return; }

    this.loading = true;
    this.error   = '';

    this.reviewService.createReview({
      nom:     this.formData.nom,
      email:   this.formData.email,
      message: this.formData.message,
      rating:  this.rating
    }).subscribe({
      next: () => { this.loading = false; this.submitted = true; },
      error: (err) => {
        this.loading = false;
        this.error   = err?.error?.msg || 'Une erreur est survenue. Veuillez réessayer.';
      }
    });
  }

  resetForm() {
    this.submitted = false;
    this.error     = '';
    this.rating    = 0;
    this.hovered   = 0;
    this.formData  = { nom: '', email: '', sujet: '', message: '' };
  }
}