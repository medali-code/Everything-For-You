import { Component, OnInit, OnDestroy, AfterViewInit, ViewChildren, QueryList, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  FormBuilder, FormGroup, Validators,
  ReactiveFormsModule, ValidationErrors
} from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';

declare const Swal: any;

function passwordMatchValidator(g: FormGroup): ValidationErrors | null {
  return g.get('password')?.value === g.get('confirm')?.value
    ? null : { mismatch: true };
}

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.css']
})
export class ForgotPasswordComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChildren('codeBox') codeBoxes!: QueryList<ElementRef<HTMLInputElement>>;

  step = 1;
  isLoading = false;
  email = '';
  codeError = '';
  serverError = '';
  codeValues = ['', '', '', '', '', ''];
  private resetToken = '';

  showPwd = false;
  showCpwd = false;
  strengthPct = 0;
  strengthColor = '#333';
  strengthLabel = '';

  step1Form!: FormGroup;
  step3Form!: FormGroup;

  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private particles: any[] = [];
  private animFrame!: number;
  private t = 0;

  constructor(private fb: FormBuilder, private authService: AuthService) {}

  ngOnInit(): void {
    this.step1Form = this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
    this.step3Form = this.fb.group({
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirm:  ['', Validators.required]
    }, { validators: passwordMatchValidator });
    this.step3Form.get('password')?.valueChanges.subscribe(v => this.updateStrength(v));
    this._injectSwal();
  }

  ngAfterViewInit(): void {
    this.canvas = document.getElementById('c3d') as HTMLCanvasElement;
    if (this.canvas) {
      this.ctx = this.canvas.getContext('2d')!;
      this._resize();
      this._initParticles();
      this._draw();
      window.addEventListener('resize', this._onResize);
    }
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animFrame);
    window.removeEventListener('resize', this._onResize);
  }

  private _injectSwal(): void {
    if (document.getElementById('swal2-script')) return;
    const s = document.createElement('script');
    s.id  = 'swal2-script';
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/sweetalert2/11.10.5/sweetalert2.all.min.js';
    document.head.appendChild(s);
  }

  private _swal(icon: 'success'|'error'|'info'|'warning', title: string, text: string, timer = 0): void {
    const fire = () => Swal.fire({
      background: '#111114',
      color: '#f0ede8',
      icon,
      iconColor: '#c59b53',
      title,
      text,
      confirmButtonColor: '#c59b53',
      confirmButtonText: 'OK',
      ...(timer ? { timer, showConfirmButton: false } : {})
    });
    typeof Swal !== 'undefined' ? fire() : setTimeout(fire, 600);
  }

  isInvalid(form: FormGroup, field: string): boolean {
    const c = form.get(field);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  passwordsMatch(): boolean {
    return this.step3Form.get('password')?.value === this.step3Form.get('confirm')?.value;
  }

  submitStep1(): void {
    if (this.step1Form.invalid) { this.step1Form.markAllAsTouched(); return; }
    this.isLoading   = true;
    this.serverError = '';
    this.email       = this.step1Form.value.email;

    this.authService.sendResetCode(this.email).subscribe({
      next: () => {
        this.isLoading = false;
        this._swal('success', 'Code envoyé !', 'Vérifiez votre boîte mail.', 2200);
        setTimeout(() => { this.step = 2; }, 2400);
      },
      error: (err) => {
        this.isLoading   = false;
        this.serverError = err.error?.msg || 'Erreur réseau. Réessayez.';
        this._swal('error', 'Erreur', this.serverError);
      }
    });
  }

  onCodeInput(event: Event, index: number): void {
    const input = event.target as HTMLInputElement;
    const val   = input.value.replace(/\D/g, '');
    input.value = val;
    this.codeValues[index] = val;
    if (val && index < 5) this.codeBoxes.toArray()[index + 1].nativeElement.focus();
  }

  onCodeKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.codeValues[index] && index > 0)
      this.codeBoxes.toArray()[index - 1].nativeElement.focus();
  }

  submitStep2(): void {
    const code = this.codeValues.join('');
    this.codeError = '';
    if (code.length < 6) { this.codeError = 'Veuillez entrer les 6 chiffres'; return; }
    this.isLoading = true;

    this.authService.verifyResetCode(this.email, code).subscribe({
      next: (res) => {
        this.isLoading  = false;
        this.resetToken = res.resetToken;
        this._swal('success', 'Code vérifié', 'Choisissez votre nouveau mot de passe.', 1800);
        setTimeout(() => { this.step = 3; }, 2000);
      },
      error: (err) => {
        this.isLoading = false;
        this.codeError = err.error?.msg || 'Code incorrect ou expiré.';
        this._swal('error', 'Code invalide', this.codeError);
      }
    });
  }

  resendCode(): void {
    this.codeValues = ['', '', '', '', '', ''];
    this.codeBoxes.toArray().forEach(b => b.nativeElement.value = '');
    this.codeError = '';

    this.authService.resendResetCode(this.email).subscribe({
      next: () => this._swal('info', 'Code renvoyé', 'Un nouveau code a été envoyé.', 2000),
      error: (err) => { this.codeError = err.error?.msg || 'Impossible de renvoyer le code.'; }
    });
  }

  submitStep3(): void {
    if (this.step3Form.invalid || !this.passwordsMatch()) {
      this.step3Form.markAllAsTouched(); return;
    }
    this.isLoading   = true;
    this.serverError = '';
    const { password, confirm } = this.step3Form.value;

    this.authService.resetPassword(this.email, this.resetToken, password, confirm).subscribe({
      next: () => {
        this.isLoading = false;
        this._swal('success', 'Mot de passe modifié !', 'Votre compte est maintenant sécurisé.', 2200);
        setTimeout(() => { this.step = 4; }, 2400);
      },
      error: (err) => {
        this.isLoading   = false;
        this.serverError = err.error?.msg || 'Erreur lors de la réinitialisation.';
        this._swal('error', 'Erreur', this.serverError);
      }
    });
  }

  updateStrength(p: string): void {
    let s = 0;
    if (p.length >= 8)          s++;
    if (/[A-Z]/.test(p))        s++;
    if (/[0-9]/.test(p))        s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    this.strengthPct = p ? (s / 4) * 100 : 0;
    if (!p) { this.strengthLabel = ''; return; }
    const map: any = {
      1: ['#8b2020', 'Faible'],
      2: ['#b86a1a', 'Moyen'],
      3: ['#c59b53', 'Bon'],
      4: ['#2e7d52', 'Fort']
    };
    [this.strengthColor, this.strengthLabel] = map[s] || map[1];
  }

  private _onResize = () => { this._resize(); this._initParticles(); };

  private _resize(): void {
    const W = this.canvas.parentElement?.clientWidth || 380;
    this.canvas.width  = W;
    this.canvas.height = 300;
  }

  private _initParticles(): void {
    this.particles = [];
    const W = this.canvas.width;
    for (let i = 0; i < 55; i++) {
      this.particles.push({
        x: Math.random() * W,   y: Math.random() * 300,
        z: Math.random() * 1.8 + 0.5,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.4,
        a: Math.random(),
        type: Math.random() < 0.18 ? 'cross' : 'dot'
      });
    }
  }

  private _draw = (): void => {
    this.animFrame = requestAnimationFrame(this._draw);
    const { ctx } = this;
    const W = this.canvas.width, H = 300;
    ctx.clearRect(0, 0, W, H);
    this.t += 0.008;

    const cols = 8, rows = 5, gx = W / cols, gy = H / rows;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const wave  = Math.sin(c * 0.6 + this.t) * 8 + Math.cos(r * 0.8 + this.t * 0.7) * 5;
        const alpha = 0.04 + Math.abs(Math.sin(c * 0.5 + r * 0.4 + this.t)) * 0.07;
        ctx.fillStyle = `rgba(197,155,83,${alpha})`;
        ctx.beginPath();
        ctx.arc(c * gx, r * gy + wave, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.strokeStyle = 'rgba(197,155,83,0.035)';
    ctx.lineWidth   = 0.5;
    for (let i = 0; i <= cols; i++) {
      ctx.beginPath();
      for (let r2 = 0; r2 <= rows * 4; r2++) {
        const wave = Math.sin(i * 0.6 + this.t) * 8 + Math.cos(r2 * 0.2 + this.t * 0.7) * 5;
        r2 === 0
          ? ctx.moveTo(i * gx, (r2 / 4) * gy + wave)
          : ctx.lineTo(i * gx, (r2 / 4) * gy + wave);
      }
      ctx.stroke();
    }

    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      ctx.fillStyle = `rgba(197,155,83,${0.22 * p.a})`;
      if (p.type === 'cross') {
        ctx.fillRect(p.x - 1, p.y - 0.3, 2.5 * p.z, 0.6);
        ctx.fillRect(p.x, p.y - 1, 0.6, 2.5 * p.z);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * p.z, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const hexes: [number, number, number][] = [
      [W * 0.12, 55, 0], [W * 0.88, 38, 1], [W * 0.5, 190, 2],
      [W * 0.08, 175, 3], [W * 0.92, 155, 4]
    ];
    hexes.forEach(([hx, hy, idx]) => {
      const sc    = 0.7 + Math.sin(this.t * 0.8 + idx) * 0.15;
      const alpha = 0.04 + Math.sin(this.t * 0.6 + idx * 1.2) * 0.03;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.scale(sc, sc);
      ctx.strokeStyle = `rgba(197,155,83,${alpha})`;
      ctx.lineWidth   = 0.8;
      ctx.beginPath();
      for (let a = 0; a < 6; a++) {
        const ang = a * Math.PI / 3;
        ctx.lineTo(Math.cos(ang) * 18, Math.sin(ang) * 18);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    });
  }
}