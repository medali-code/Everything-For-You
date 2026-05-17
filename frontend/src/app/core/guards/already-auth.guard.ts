import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const alreadyAuthGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const role = authService.getRole();

  if (role === 'admin')   return router.createUrlTree(['/app/admin/dashboard']);
  if (role === 'vendeur') return router.createUrlTree(['/app/vendeur/dashboard']);
  if (role === 'client')  return router.createUrlTree(['/app/client/catalogue']);

  return true;
};