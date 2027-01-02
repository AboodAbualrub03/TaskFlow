import { Routes } from '@angular/router';

import { LoginComponent } from './components/login/login.component';
import { LayoutComponent } from './components/layout/layout.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { UsersComponent } from './components/users/users.component';
import { Tasks } from './components/tasks/tasks.component';
import { ProjectsComponent } from './components/projects/projects.component';
import { ProjectDetailsComponent } from './components/projects/project-details/project-details.component';
import { TaskDetailsComponent } from './components/tasks/task-details/task-details.component';
import { authGuard } from './auth-guard/auth.guard';
import { roleGuard } from './auth-guard/role.guard';

export const routes: Routes = [
  {
    path: 'login',
    component: LoginComponent,
  },

  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],

    children: [
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },

      {
        path: 'dashboard',
        component: DashboardComponent,
        canActivate: [authGuard],
      },

      {
        path: 'users',
        component: UsersComponent,
        canActivate: [authGuard, roleGuard],
        data: {
          roles: ['Admin'],
        },
      },

      {
        path: 'projects',
        component: ProjectsComponent,
        canActivate: [authGuard, roleGuard],
        data: {
          roles: ['Admin', 'Manager', 'Employee'],
        },
      },
      {
        path: 'projects/:id',
        component: ProjectDetailsComponent,
        canActivate: [authGuard, roleGuard],
        data: {
          roles: ['Admin', 'Manager', 'Employee'],
        },
      },
      {
        path: 'tasks',
        component: Tasks,
        canActivate: [authGuard, roleGuard],
        data: {
          roles: ['Admin', 'Manager', 'Employee'],
        },
      },
      {
        path: 'tasks/:id',
        component: TaskDetailsComponent,
        canActivate: [authGuard, roleGuard],
        data: {
          roles: ['Admin', 'Manager', 'Employee'],
        },
      },
    ],
  },

  {
    path: '**',
    redirectTo: '',
  },
];
