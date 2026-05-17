import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { Router } from '@angular/router';
import { AuthResponse, LoginRequest, RegisterRequest } from '../models/utilisateur.model';
import { jwtDecode } from 'jwt-decode';

interface JwtPayload {
  id: string;
  role?: string;
  nom?: string;
  email?: string;
  exp?: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API       = 'http://localhost:5000/api/auth';
  private readonly TOKEN_KEY = 'token';

  private _token = signal<string | null>(null);

  currentUser = computed(() => {
    const token = this._token();
    if (!token) return null;
    try {
      const d = jwtDecode<JwtPayload>(token);
      return { id: d.id, role: d.role ?? null, nom: d.nom ?? null, email: d.email ?? null };
    } catch { return null; }
  });

  constructor(private http: HttpClient, private router: Router) {
    const stored = localStorage.getItem(this.TOKEN_KEY);
    if (stored) this._token.set(stored);
  }

  // ── Normal login ──────────────────────────────────────────────────────────
  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API}/login`, credentials).pipe(
      tap(res => { if (res?.token) this._saveToken(res.token); })
    );
  }

  // ── Gmail OTP login — Step 1 ──────────────────────────────────────────────
  sendEmailLoginCode(email: string): Observable<{ msg: string; email: string }> {
    return this.http.post<{ msg: string; email: string }>(
      `${this.API}/email-login/send`, { email }
    );
  }

  // ── Gmail OTP login — Step 2 ──────────────────────────────────────────────
  verifyEmailLoginCode(email: string, code: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(
      `${this.API}/email-login/verify`, { email, code }
    ).pipe(
      tap(res => { if (res?.token) this._saveToken(res.token); })
    );
  }

  // ── Registration ──────────────────────────────────────────────────────────
  register(data: RegisterRequest): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.API}/register`, data);
  }

  verifyRegistration(email: string, code: string): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.API}/verify-register`, { email, code });
  }

  resendRegistrationCode(email: string): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.API}/resend-register`, { email });
  }

  // ── Forgot Password — Step 1 : envoyer le code ───────────────────────────
  sendResetCode(email: string): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.API}/forgot-password`, { email });
  }

  // ── Forgot Password — Step 2 : vérifier le code → resetToken ─────────────
  verifyResetCode(email: string, code: string): Observable<{ msg: string; resetToken: string }> {
    return this.http.post<{ msg: string; resetToken: string }>(
      `${this.API}/verify-reset-code`, { email, code }
    );
  }

  // ── Forgot Password — Step 3 : nouveau mot de passe ──────────────────────
  resetPassword(
    email: string,
    resetToken: string,
    password: string,
    confirmPassword: string
  ): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.API}/reset-password`, {
      email,
      resetToken,
      password,
      confirmPassword
    });
  }

  // ── Forgot Password — Renvoyer le code ────────────────────────────────────
  resendResetCode(email: string): Observable<{ msg: string }> {
    return this.http.post<{ msg: string }>(`${this.API}/forgot-password/resend`, { email });
  }

  // ── Auth helpers ──────────────────────────────────────────────────────────
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this._token.set(null);
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    const token = this._token();
    if (!token) return null;
    try {
      const d = jwtDecode<JwtPayload>(token);
      if (d.exp && d.exp < Math.floor(Date.now() / 1000)) {
        this._clearToken();
        return null;
      }
      return token;
    } catch { this._clearToken(); return null; }
  }

  isLoggedIn()              { return this.getToken() !== null; }
  getRole(): string | null  { return this.currentUser()?.role ?? null; }
  getUserId(): string | null { return this.currentUser()?.id ?? null; }

  navigateByRole(): void {
    const role = this.getRole();
    if (role === 'admin')        this.router.navigate(['/app/admin/dashboard']);
    else if (role === 'vendeur') this.router.navigate(['/app/vendeur/dashboard']);
    else                         this.router.navigate(['/app/client/catalogue']);
  }

  private _saveToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    this._token.set(token);
  }

  private _clearToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    this._token.set(null);
  }
}