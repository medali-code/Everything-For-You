import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const vendeurGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.currentUser();

  if (user?.role === 'vendeur') return true;

  if (user?.role === 'admin') router.navigate(['/app/admin/dashboard']);
  else if (user?.role === 'client') router.navigate(['/app/client/catalogue']);
  else router.navigate(['/auth/login']);

  return false;
};