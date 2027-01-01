import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route, state) => {

    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {

        authService.logout();

        return router.createUrlTree(['/login']);

    }

    const userRole = authService.getRole();

    const allowedRoles = route.data['roles'] as string[];

    if (userRole && allowedRoles?.includes(userRole)) {

        return true;

    }

    return router.createUrlTree(['/dashboard']);

};