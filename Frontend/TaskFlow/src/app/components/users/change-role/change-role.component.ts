import {
    Component,
    inject,
    input,
    output,
    signal,
    computed,
    OnInit
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { UsersService } from '../../../services/users.service';

import {
    User,
    UpdateUserRole
} from '../../../interfaces/user.interface';

import { UserRole } from '../../../enums/user-role.enum';

@Component({
    selector: 'app-change-role',
    templateUrl: './change-role.component.html',
    styleUrl: './change-role.component.scss'
})
export class ChangeRoleComponent implements OnInit {

    private _usersService = inject(UsersService);

    user = input.required<User>();

    closed = output<void>();

    roleChanged = output<void>();

    selectedRole = signal<UserRole | null>(null);

    currentRole = signal<UserRole | null>(null);

    isSaving = signal(false);

    errorMessage = signal('');

    roles = [
        {
            value: UserRole.Admin,
            label: 'Admin',
            description: 'Full access to workspace management.'
        },
        {
            value: UserRole.Manager,
            label: 'Manager',
            description: 'Manage projects, tasks and project members.'
        },
        {
            value: UserRole.Employee,
            label: 'Employee',
            description: 'Access assigned work and permitted projects.'
        }
    ];

    hasChanges = computed(() => {

        return (
            this.currentRole() !== null &&
            this.selectedRole() !== null &&
            this.selectedRole() !== this.currentRole()
        );

    });

    ngOnInit(): void {

        this.loadCurrentRole();

    }

    // Load Current User Role

    loadCurrentRole() {

        const role = this.roles.find(
            item => item.label === this.user().role
        );

        if (!role) {

            this.errorMessage.set(
                'Unable to identify the current user role.'
            );

            return;

        }

        this.currentRole.set(role.value);

        this.selectedRole.set(role.value);

    }

    // Select New Role

    selectRole(role: UserRole) {

        if (this.isSaving()) {
            return;
        }

        this.selectedRole.set(role);

        this.errorMessage.set('');

    }

    // Get User Initials

    getInitials(): string {

        const user = this.user();

        return (
            user.firstName.charAt(0) +
            user.lastName.charAt(0)
        ).toUpperCase();

    }

    // Close Modal

    close() {

        if (this.isSaving()) {
            return;
        }

        this.closed.emit();

    }

    // Update User Role

    updateRole() {

        const role = this.selectedRole();

        if (
            this.isSaving() ||
            !this.hasChanges() ||
            role === null
        ) {
            return;
        }

        const request: UpdateUserRole = {
            role: role
        };

        this.isSaving.set(true);

        this.errorMessage.set('');

        this._usersService
            .updateRole(this.user().id, request)
            .pipe(
                finalize(() => {

                    this.isSaving.set(false);

                })
            )
            .subscribe({

                next: () => {

                    this.roleChanged.emit();

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // Handle Backend Errors

    private getErrorMessage(
        error: HttpErrorResponse
    ): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.error?.errors) {

            const messages = Object.values(
                error.error.errors
            ).flat();

            const message = messages.find(
                item => typeof item === 'string'
            );

            if (typeof message === 'string') {

                return message;

            }

        }

        return 'Unable to change user role. Please try again.';

    }

}