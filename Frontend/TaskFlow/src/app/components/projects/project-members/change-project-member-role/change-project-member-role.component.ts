import {
    Component,
    inject,
    input,
    output,
    signal,
    computed,
    OnInit,
    DestroyRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ProjectMembersService } from '../../../../services/project-members.service';

import {
    ProjectMember,
    UpdateProjectMemberRole
} from '../../../../interfaces/project-member.interface';

import { ProjectMemberRole } from '../../../../enums/project-member-role.enum';

@Component({
    selector: 'app-change-project-member-role',
    imports: [
        FormsModule
    ],
    templateUrl: './change-project-member-role.component.html',
    styleUrl: './change-project-member-role.component.scss'
})
export class ChangeProjectMemberRoleComponent implements OnInit {

    private _projectMembersService = inject(ProjectMembersService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Inputs & Outputs
    // ==============================

    projectId = input.required<number>();

    member = input.required<ProjectMember>();

    isLastActiveProjectManager = input(false);

    closed = output<void>();

    roleUpdated = output<void>();

    // ==============================
    // State
    // ==============================

    selectedRole = signal<ProjectMemberRole | null>(null);

    isSubmitting = signal(false);

    errorMessage = signal('');

    roles = [
        {
            value: ProjectMemberRole.Member,
            label: 'Member'
        },
        {
            value: ProjectMemberRole.ProjectManager,
            label: 'Project Manager'
        }
    ];

    // ==============================
    // Current Role
    // ==============================

    currentRole = computed(() => {

        const role = this.member().projectRole;

        if (role === 'ProjectManager') {
            return ProjectMemberRole.ProjectManager;
        }

        if (role === 'Member') {
            return ProjectMemberRole.Member;
        }

        return null;

    });

    hasChanges = computed(() =>
        this.selectedRole() !== this.currentRole()
    );

    canSubmit = computed(() => {

        const role = this.selectedRole();

        return role !== null &&
            this.currentRole() !== null &&
            this.member().isActive &&
            this.hasChanges() &&
            this.canSelectRole(role) &&
            !this.isSubmitting();

    });

    // ==============================
    // Initialization
    // ==============================

    ngOnInit(): void {

        this.selectedRole.set(
            this.currentRole()
        );

    }

    // ==============================
    // Role Validation
    // ==============================

    canSelectRole(role: ProjectMemberRole): boolean {

        const member = this.member();

        if (!member.isActive) {
            return false;
        }

        if (role === ProjectMemberRole.ProjectManager) {

            return member.userRole === 'Manager' ||
                member.userRole === 'Admin';

        }

        if (role === ProjectMemberRole.Member) {

            return !(
                member.projectRole === 'ProjectManager' &&
                this.isLastActiveProjectManager()
            );

        }

        return false;

    }

    onRoleChange(role: ProjectMemberRole): void {

        if (
            this.isSubmitting() ||
            !this.canSelectRole(role)
        ) {
            return;
        }

        this.selectedRole.set(role);

        this.errorMessage.set('');

    }

    // ==============================
    // Update Project Role
    // ==============================

    updateRole(): void {

        if (!this.canSubmit()) {
            return;
        }

        const role = this.selectedRole();

        if (role === null) {
            return;
        }

        const request: UpdateProjectMemberRole = {

            role: role

        };

        this.isSubmitting.set(true);

        this.errorMessage.set('');

        this._projectMembersService
            .updateRole(
                this.projectId(),
                this.member().userId,
                request
            )
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() =>
                    this.isSubmitting.set(false)
                )

            )
            .subscribe({

                next: () => {

                    this.roleUpdated.emit();

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Close Modal
    // ==============================

    close(): void {

        if (this.isSubmitting()) {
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

            return 'You do not have permission to change this project role.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.status === 404) {

            return 'Project member not found.';

        }

        if (error.status === 400) {

            return 'The selected project role is invalid or cannot be assigned.';

        }

        if (error.status === 409) {

            return 'The project role cannot be changed due to a membership conflict.';

        }

        return 'Unable to update project role. Please try again.';

    }

}