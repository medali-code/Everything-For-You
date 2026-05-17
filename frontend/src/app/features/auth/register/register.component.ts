import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { Role } from '../../../core/models/utilisateur.model';
import { FooterComponent } from '../../../shared/components/footer/footer.component';
import { NavbaarComponent } from '../../../shared/components/navbaar/navbaar.component';

type Step = 'form' | 'verify';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [FormsModule, RouterLink, CommonModule, FooterComponent, NavbaarComponent],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css',
})
export class RegisterComponent {
  step = signal<Step>('form');

  form = {
    nom: '', email: '', mdp: '',
    role: 'client' as Role,
    tel: '', adresse: '',
  };
  confirmMdp       = '';
  verificationCode = '';
  registeredEmail  = signal('');

  erreur  = signal('');
  success = signal('');
  loading = signal(false);
  showPassword = signal(false);
  showConfirm  = signal(false);
  resendTimer  = signal(0);

  constructor(private authService: AuthService, private router: Router) {}

  get isVendeur() { return this.form.role === 'vendeur'; }

  setRole(role: Role) {
    this.form.role = role;
    if (role === 'client') this.form.adresse = '';
  }

  togglePassword() { this.showPassword.update(v => !v); }
  toggleConfirm()  { this.showConfirm.update(v => !v); }

  passwordStrength(): { score: number; label: string; color: string } {
    const p = this.form.mdp;
    if (!p) return { score: 0, label: '', color: '' };
    let s = 0;
    if (p.length >= 8) s++;
    if (/[A-Z]/.test(p)) s++;
    if (/[0-9]/.test(p)) s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    const map = [
      { label: 'Très faible', color: '#ef4444' },
      { label: 'Faible',      color: '#f97316' },
      { label: 'Moyen',       color: '#f59e0b' },
      { label: 'Fort',        color: '#22c55e' },
      { label: 'Très fort',   color: '#16a34a' },
    ];
    return { score: s, ...map[s] };
  }

  onOtpInput(event: Event) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/\D/g, '').slice(0, 6);
    this.verificationCode = input.value;
  }

  onSubmit() {
    this.erreur.set('');
    if (!this.form.nom.trim())     return this.erreur.set('Le nom est obligatoire.');
    if (!this.form.email.trim())   return this.erreur.set("L'email est obligatoire.");
    if (!this.form.mdp)            return this.erreur.set('Le mot de passe est obligatoire.');
    if (this.form.mdp.length < 6)  return this.erreur.set('Le mot de passe doit contenir au moins 6 caractères.');
    if (this.form.mdp !== this.confirmMdp) return this.erreur.set('Les mots de passe ne correspondent pas.');
    if (this.isVendeur && !this.form.adresse.trim()) return this.erreur.set("L'adresse est obligatoire pour un vendeur.");

    this.loading.set(true);
    this.authService.register({
      nom: this.form.nom, email: this.form.email,
      password: this.form.mdp, role: this.form.role,
      tel: this.form.tel, adresse: this.form.adresse,
    }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.registeredEmail.set(this.form.email);
        this.step.set('verify');
        this.success.set(res.msg || 'Vérifiez votre email pour continuer.');
        this.startResendTimer();
      },
      error: (err) => {
        this.erreur.set(err?.error?.msg ?? "Erreur lors de l'inscription.");
        this.loading.set(false);
      },
    });
  }

  onVerify() {
    this.erreur.set('');
    if (!this.verificationCode || this.verificationCode.length !== 6)
      return this.erreur.set('Entrez le code à 6 chiffres.');
    this.loading.set(true);
    this.authService.verifyRegistration(this.registeredEmail(), this.verificationCode).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/auth/login'], { queryParams: { verified: 'true' } });
      },
      error: (err) => {
        this.erreur.set(err?.error?.msg ?? 'Code invalide ou expiré.');
        this.loading.set(false);
      },
    });
  }

  resendCode() {
    if (this.resendTimer() > 0) return;
    this.authService.resendRegistrationCode(this.registeredEmail()).subscribe({
      next: () => { this.success.set('Nouveau code envoyé.'); this.startResendTimer(); },
      error: () => this.erreur.set("Erreur lors de l'envoi du code."),
    });
  }

  goBackToForm() {
    this.step.set('form');
    this.verificationCode = '';
    this.erreur.set('');
    this.success.set('');
  }

  private startResendTimer(s = 60) {
    this.resendTimer.set(s);
    const id = setInterval(() => {
      this.resendTimer.update(v => { if (v <= 1) { clearInterval(id); return 0; } return v - 1; });
    }, 1000);
  }
}