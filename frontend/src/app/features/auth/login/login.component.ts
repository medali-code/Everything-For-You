import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { NavbaarComponent } from '../../../shared/components/navbaar/navbaar.component';
import { FooterComponent } from '../../../shared/components/footer/footer.component';

type LoginMode = 'password' | 'gmail-email' | 'gmail-code';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink, CommonModule, NavbaarComponent, FooterComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  // ── Mode ────────────────────────────────────────────────────────────────────
  mode = signal<LoginMode>('password');

  // ── Normal login form ────────────────────────────────────────────────────────
  form = { email: '', password: '' };
  showPassword = signal(false);

  // ── Gmail OTP flow ───────────────────────────────────────────────────────────
  gmailEmail   = '';
  otpCode      = '';
  sentEmail    = signal('');   // email to which code was sent (display)
  resendTimer  = signal(0);    // countdown seconds

  // ── Shared state ─────────────────────────────────────────────────────────────
  erreur  = signal('');
  success = signal('');
  loading = signal(false);

  constructor(
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.route.queryParams.subscribe(p => {
      if (p['verified'] === 'true')
        this.success.set('Email vérifié ! Vous pouvez maintenant vous connecter.');
      if (p['registered'] === 'true')
        this.success.set('Compte créé ! Vérifiez votre email pour activer votre compte.');
    });
  }

  // ── Helpers ──────────────────────────────────────────────────────────────────
  togglePassword() { this.showPassword.update(v => !v); }

  switchToGmail() {
    this.erreur.set('');
    this.success.set('');
    this.gmailEmail = '';
    this.mode.set('gmail-email');
  }

  switchToPassword() {
    this.erreur.set('');
    this.success.set('');
    this.mode.set('password');
  }

  backToGmailEmail() {
    this.erreur.set('');
    this.otpCode = '';
    this.mode.set('gmail-email');
  }

  // ── Normal login ──────────────────────────────────────────────────────────────
  onSubmit(): void {
    this.erreur.set('');
    this.success.set('');
    if (!this.form.email.trim() || !this.form.password) {
      return this.erreur.set('Veuillez remplir tous les champs.');
    }
    this.loading.set(true);
    this.authService.login({ email: this.form.email, password: this.form.password }).subscribe({
      next: () => { this.loading.set(false); this.authService.navigateByRole(); },
      error: (err) => {
        this.loading.set(false);
        if (err?.error?.needsVerification) {
          this.success.set('');
          this.erreur.set('Email non vérifié. Consultez votre boîte mail pour activer votre compte.');
        } else {
          this.erreur.set(err?.error?.msg ?? 'Email ou mot de passe incorrect.');
        }
      },
    });
  }

  // ── Gmail OTP — Step 1: send code ────────────────────────────────────────────
  onSendCode(): void {
    this.erreur.set('');
    if (!this.gmailEmail.trim()) return this.erreur.set('Entrez votre adresse email.');
    this.loading.set(true);
    this.authService.sendEmailLoginCode(this.gmailEmail.trim()).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.sentEmail.set(res.email);
        this.otpCode = '';
        this.mode.set('gmail-code');
        this.startResendTimer();
      },
      error: (err) => {
        this.loading.set(false);
        this.erreur.set(err?.error?.msg ?? 'Erreur lors de l\'envoi du code.');
      },
    });
  }

  // ── Gmail OTP — Step 2: verify code ──────────────────────────────────────────
  onVerifyCode(): void {
    this.erreur.set('');
    if (!this.otpCode || this.otpCode.length !== 6) {
      return this.erreur.set('Entrez le code à 6 chiffres reçu par email.');
    }
    this.loading.set(true);
    this.authService.verifyEmailLoginCode(this.sentEmail(), this.otpCode).subscribe({
      next: () => { this.loading.set(false); this.authService.navigateByRole(); },
      error: (err) => {
        this.loading.set(false);
        this.erreur.set(err?.error?.msg ?? 'Code invalide ou expiré.');
      },
    });
  }

  // ── Resend OTP ────────────────────────────────────────────────────────────────
  resendCode(): void {
    if (this.resendTimer() > 0) return;
    this.erreur.set('');
    this.authService.sendEmailLoginCode(this.sentEmail()).subscribe({
      next: () => {
        this.success.set('Nouveau code envoyé.');
        this.startResendTimer();
      },
      error: (err) => this.erreur.set(err?.error?.msg ?? 'Erreur lors du renvoi.'),
    });
  }

  private startResendTimer(seconds = 60): void {
    this.resendTimer.set(seconds);
    const interval = setInterval(() => {
      this.resendTimer.update(v => {
        if (v <= 1) { clearInterval(interval); return 0; }
        return v - 1;
      });
    }, 1000);
  }

  // ── OTP input: only digits, max 6 ────────────────────────────────────────────
  onOtpInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/\D/g, '').slice(0, 6);
    this.otpCode = input.value;
  }
}