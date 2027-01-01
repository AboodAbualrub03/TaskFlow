import { Component, inject, computed } from '@angular/core';

import {
    Router,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    NavigationEnd
} from '@angular/router';

import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AuthService } from '../../services/auth.service';

@Component({
    selector: 'app-layout',
    imports: [
        RouterOutlet,
        RouterLink,
        RouterLinkActive
    ],
    templateUrl: './layout.component.html',
    styleUrl: './layout.component.scss'
})
export class LayoutComponent {

    private _authService = inject(AuthService);
    private _router = inject(Router);

    isSidebarCollapsed = false;
    isMobileMenuOpen = false;
    isProfileMenuOpen = false;

    currentUser = this._authService.getSession();

    // Track current route

    private currentUrl = toSignal(
        this._router.events.pipe(
            filter(event => event instanceof NavigationEnd),
            map(event => event.urlAfterRedirects)
        ),
        {
            initialValue: this._router.url
        }
    );

    // Dynamic Breadcrumb

    pageTitle = computed(() => {

        const page = this.currentUrl()
            .split(/[?#]/)[0]
            .split('/')[1];

        switch (page) {

            case 'dashboard':
                return 'Dashboard';

            case 'users':
                return 'Users';

            case 'projects':
                return 'Projects';

            case 'tasks':
                return 'Tasks';

            case 'my-tasks':
                return 'My Tasks';

            case 'profile':
                return 'Profile';

            default:
                return 'Workspace';

        }

    });

    get fullName(): string {

        if (!this.currentUser) {
            return '';
        }

        return `${this.currentUser.firstName} ${this.currentUser.lastName}`;

    }

    get initials(): string {

        if (!this.currentUser) {
            return 'U';
        }

        return (
            this.currentUser.firstName.charAt(0) +
            this.currentUser.lastName.charAt(0)
        ).toUpperCase();

    }

    get role(): string {

        return this.currentUser?.role ?? '';

    }

    get isAdmin(): boolean {

        return this.role === 'Admin';

    }

    toggleSidebar() {

        this.isSidebarCollapsed =
            !this.isSidebarCollapsed;

    }

    toggleMobileMenu() {

        this.isMobileMenuOpen =
            !this.isMobileMenuOpen;

    }

    closeMobileMenu() {

        this.isMobileMenuOpen = false;

    }

    toggleProfileMenu() {

        this.isProfileMenuOpen =
            !this.isProfileMenuOpen;

    }

    logout() {

        this._authService.logout();

        this._router.navigate(
            ['/login'],
            { replaceUrl: true }
        );

    }

}