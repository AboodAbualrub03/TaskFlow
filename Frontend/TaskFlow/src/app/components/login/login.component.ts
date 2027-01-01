import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-login',
    imports: [ReactiveFormsModule],
    templateUrl: './login.component.html',
    styleUrl: './login.component.scss'
})
export class LoginComponent {

    private _fb = inject(FormBuilder);
    private _authService = inject(AuthService);
    private _router = inject(Router);

    isLoading = false;
    showPassword = false;
    errorMessage = '';

    loginForm = this._fb.nonNullable.group({

        email: ['', [
            Validators.required,
            Validators.email
        ]],

        password: ['', [
            Validators.required
        ]]

    });

    togglePassword() {

        this.showPassword = !this.showPassword;

    }

    login() {

        if (this.isLoading) {
            return;
        }

        this.errorMessage = '';

        if (this.loginForm.invalid) {

            this.loginForm.markAllAsTouched();

            return;

        }

        this.isLoading = true;

        this._authService.login(
            this.loginForm.getRawValue()
        ).pipe(

            finalize(() => {
                this.isLoading = false;
            })

        ).subscribe({

            next: (response) => {

                this._authService.saveSession(response);

                this._router.navigate(['/dashboard']);

            },

            error: (error: HttpErrorResponse) => {

                switch (error.status) {

                    case 0:
                        this.errorMessage =
                            'Unable to connect to the server.';
                        break;

                    case 400:
                        this.errorMessage =
                            'Please check your login details.';
                        break;

                    case 401:
                        this.errorMessage =
                            'Invalid email or password.';
                        break;

                    case 403:
                        this.errorMessage =
                            'Access denied.';
                        break;

                    default:
                        this.errorMessage =
                            'Unable to sign in. Please try again.';
                        break;

                }

            }

        });

    }

}