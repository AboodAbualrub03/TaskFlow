import {
    Component,
    inject,
    input,
    output,
    signal,
    computed
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { UsersService } from '../../../services/users.service';

import {
    User,
    UpdateUserStatus
} from '../../../interfaces/user.interface';

@Component({
    selector: 'app-change-status',
    templateUrl: './change-status.component.html',
    styleUrl: './change-status.component.scss'
})
export class ChangeStatusComponent {

    private _usersService = inject(UsersService);

    user = input.required<User>();

    closed = output<void>();

    statusChanged = output<boolean>();

    isSaving = signal(false);

    errorMessage = signal('');

    // Determine the new account status

    newStatus = computed(() => {

        return !this.user().isActive;

    });

    // Modal Title

    modalTitle = computed(() => {

        return this.newStatus()
            ? 'Activate account?'
            : 'Deactivate account?';

    });

    // Modal Description

    modalDescription = computed(() => {

        return this.newStatus()
            ? 'This user will regain access to TaskFlow according to their assigned role.'
            : 'This user will no longer be able to sign in or access the workspace.';

    });

    // Confirmation Button

    buttonText = computed(() => {

        return this.newStatus()
            ? 'Activate account'
            : 'Deactivate account';

    });

    // User Initials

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

    // Update Account Status

    updateStatus() {

        if (this.isSaving()) {
            return;
        }

        const request: UpdateUserStatus = {

            isActive: this.newStatus()

        };

        this.isSaving.set(true);

        this.errorMessage.set('');

        this._usersService
            .updateStatus(this.user().id, request)
            .pipe(
                finalize(() => {

                    this.isSaving.set(false);

                })
            )
            .subscribe({

                next: () => {

                    this.statusChanged.emit(
                        request.isActive
                    );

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

        return 'Unable to update account status. Please try again.';

    }

}