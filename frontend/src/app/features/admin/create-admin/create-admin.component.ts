import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-create-admin',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './create-admin.component.html',
  styleUrl: './create-admin.component.css'
})
export class CreateAdminComponent {
  form = {
    nom: '',
    email: '',
    password: '',
    tel: '',
    adresse: ''
  };

  erreur = signal('');
  succes = signal('');
  loading = signal(false);

  constructor(private authService: AuthService) {}

  onSubmit(): void {
    this.erreur.set('');
    this.succes.set('');
    this.loading.set(true);

    this.authService.register({
      nom: this.form.nom,
      email: this.form.email,
      password: this.form.password,
      role: 'admin',
      tel: this.form.tel || undefined,
      adresse: this.form.adresse || undefined
    }).subscribe({
      next: () => {
        this.succes.set('✅ Admin créé avec succès !');
        this.form = { nom: '', email: '', password: '', tel: '', adresse: '' };
        this.loading.set(false);
      },
      error: (err) => {
        this.erreur.set(err?.error?.msg ?? 'Erreur lors de la création de l\'admin.');
        this.loading.set(false);
      }
    });
  }
}