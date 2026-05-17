import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const user = authService.currentUser();

  if (user?.role === 'admin') return true;

  if (user?.role === 'vendeur') router.navigate(['/app/vendeur/dashboard']);
  else if (user?.role === 'client') router.navigate(['/app/client/catalogue']);
  else router.navigate(['/auth/login']);

  return false;
};