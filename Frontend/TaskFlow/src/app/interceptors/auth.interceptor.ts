import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {

    const authService = inject(AuthService);
    const token = authService.getToken();

    const isApiRequest =
        req.url.startsWith(environment.apiUrl + "/");

    const isAuthRequest =
        req.url === environment.apiUrl + "/Auth/login" ||
        req.url === environment.apiUrl + "/Auth/register";

    if (token && authService.isLoggedIn() &&
        isApiRequest && !isAuthRequest) {

        req = req.clone({

            setHeaders: {
                Authorization: `Bearer ${token}`
            }

        });

    }

    return next(req);

};