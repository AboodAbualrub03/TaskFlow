import {
    Component,
    inject,
    input,
    output,
    signal,
    computed,
    DestroyRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ProjectMembersService } from '../../../../services/project-members.service';

import { ProjectMember } from '../../../../interfaces/project-member.interface';

@Component({
    selector: 'app-remove-project-member',
    imports: [
        FormsModule
    ],
    templateUrl: './remove-project-member.component.html',
    styleUrl: './remove-project-member.component.scss'
})
export class RemoveProjectMemberComponent {

    private _projectMembersService = inject(ProjectMembersService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Inputs & Outputs
    // ==============================

    projectId = input.required<number>();

    member = input.required<ProjectMember>();

    isLastActiveProjectManager = input(false);

    closed = output<void>();

    memberRemoved = output<number>();

    // ==============================
    // State
    // ==============================

    confirmationName = signal('');

    isRemoving = signal(false);

    errorMessage = signal('');

    // ==============================
    // Validation
    // ==============================

    canRemove = computed(() =>

        this.confirmationName().trim() === this.getFullName() &&

        !this.isLastActiveProjectManager() &&

        !this.isRemoving()

    );

    // ==============================
    // Remove Project Member
    // ==============================

    removeMember(): void {

        if (!this.canRemove()) {
            return;
        }

        const userId = this.member().userId;

        this.isRemoving.set(true);

        this.errorMessage.set('');

        this._projectMembersService
            .delete(
                this.projectId(),
                userId
            )
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() =>
                    this.isRemoving.set(false)
                )

            )
            .subscribe({

                next: () => {

                    this.memberRemoved.emit(userId);

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Confirmation
    // ==============================

    onConfirmationChange(value: string): void {

        this.confirmationName.set(value);

        this.errorMessage.set('');

    }

    // ==============================
    // Close Modal
    // ==============================

    close(): void {

        if (this.isRemoving()) {
            return;
        }

        this.closed.emit();

    }

    // ==============================
    // Helpers
    // ==============================

    getFullName(): string {

        const member = this.member();

        return `${member.firstName} ${member.lastName}`;

    }

    getInitials(): string {

        const member = this.member();

        return (
            (member.firstName?.charAt(0) ?? '') +
            (member.lastName?.charAt(0) ?? '')
        ).toUpperCase();

    }

    getRoleLabel(role: string): string {

        return role === 'ProjectManager'
            ? 'Project Manager'
            : role;

    }

    // ==============================
    // Error Handling
    // ==============================

    private getErrorMessage(error: HttpErrorResponse): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (error.status === 403) {

            return 'You do not have permission to remove this project member.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.status === 404) {

            return 'Project member not found.';

        }

        if (error.status === 400) {

            return 'This member cannot be removed from the project.';

        }

        if (error.status === 409) {

            return 'The member cannot be removed due to a membership conflict.';

        }

        return 'Unable to remove project member. Please try again.';

    }

}