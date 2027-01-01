import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { LayoutComponent } from './components/layout/layout.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { UsersComponent } from './components/users/users.component';

import { authGuard } from './auth-guard/auth.guard';
import { roleGuard } from './auth-guard/role.guard';

export const routes: Routes = [

    {
        path: 'login',
        component: LoginComponent
    },

    {
        path: '',
        component: LayoutComponent,
        canActivate: [authGuard],

        children: [

            {
                path: '',
                redirectTo: 'dashboard',
                pathMatch: 'full'
            },

            {
                path: 'dashboard',
                component: DashboardComponent,
                canActivate: [authGuard]
            },

            {
                path: 'users',
                component: UsersComponent,
                canActivate: [authGuard, roleGuard],
                data: {
                    roles: ['Admin']
                }
            }

        ]
    },

    {
        path: '**',
        redirectTo: ''
    }

];