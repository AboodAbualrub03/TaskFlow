import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Login, Register, AuthResponse } from '../interfaces/auth.interface';
import { User } from '../interfaces/user.interface';

@Injectable({
    providedIn: 'root'
})
export class AuthService {

    private _http = inject(HttpClient);
    private apiUrl = environment.apiUrl + "/Auth";

    login(login: Login) {

        return this._http.post<AuthResponse>(
            this.apiUrl + "/login", login
        );

    }

    register(register: Register) {

        return this._http.post<User>(
            this.apiUrl + "/register", register
        );

    }

    saveSession(response: AuthResponse) {

        localStorage.setItem("auth", JSON.stringify(response));

    }

    getSession(): AuthResponse | null {

        const auth = localStorage.getItem("auth");

        return auth ? JSON.parse(auth) : null;

    }

    getToken(): string | null {

        return this.getSession()?.token ?? null;

    }

    getRole(): string | null {

        return this.getSession()?.role ?? null;

    }

    isLoggedIn(): boolean {

        const auth = this.getSession();

        if (!auth || !auth.token) {
            return false;
        }

        return new Date(auth.expiresAt).getTime() > Date.now();

    }

    logout() {

        localStorage.removeItem("auth");

    }

}