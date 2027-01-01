import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { environment } from '../../environments/environment';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {

    const authService = inject(AuthService);
    const router = inject(Router);

    const isApiRequest =
        req.url.startsWith(environment.apiUrl + "/");

    const isAuthRequest =
        req.url === environment.apiUrl + "/Auth/login" ||
        req.url === environment.apiUrl + "/Auth/register";

    return next(req).pipe(

        catchError((error: HttpErrorResponse) => {

            if (isApiRequest) {

                switch (error.status) {

                    case 0:
                        console.error("Unable to connect to the server.");
                        break;

                    case 400:
                        console.error("Bad Request.");
                        break;

                    case 401:

                        if (!isAuthRequest) {

                            authService.logout();

                            router.navigate(['/login']);

                        }

                        break;

                    case 403:
                        console.error("Access Denied.");
                        break;

                    case 404:
                        console.error("Resource Not Found.");
                        break;

                    case 500:
                        console.error("Internal Server Error.");
                        break;

                    default:
                        console.error("Unexpected Error.");
                        break;

                }

            }

            return throwError(() => error);

        })

    );

};