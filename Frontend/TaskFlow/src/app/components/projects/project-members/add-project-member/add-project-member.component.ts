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
import { expand, reduce, EMPTY, finalize } from 'rxjs';

import { UsersService } from '../../../../services/users.service';
import { ProjectMembersService } from '../../../../services/project-members.service';

import { User } from '../../../../interfaces/user.interface';

import {
    ProjectMember,
    AddProjectMember
} from '../../../../interfaces/project-member.interface';

import { ProjectMemberRole } from '../../../../enums/project-member-role.enum';

@Component({
    selector: 'app-add-project-member',
    imports: [
        FormsModule
    ],
    templateUrl: './add-project-member.component.html',
    styleUrl: './add-project-member.component.scss'
})
export class AddProjectMemberComponent implements OnInit {

    private _usersService = inject(UsersService);

    private _projectMembersService = inject(ProjectMembersService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Inputs & Outputs
    // ==============================

    projectId = input.required<number>();

    existingMembers = input.required<ProjectMember[]>();

    closed = output<void>();

    memberAdded = output<ProjectMember>();

    // ==============================
    // State
    // ==============================

    users = signal<User[]>([]);

    isLoadingUsers = signal(false);

    isSubmitting = signal(false);

    usersError = signal('');

    errorMessage = signal('');

    searchText = signal('');

    selectedUserId = signal<number | null>(null);

    selectedRole = signal<ProjectMemberRole>(
        ProjectMemberRole.Member
    );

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
    // Available Users
    // ==============================

    availableUsers = computed(() => {

        const existingIds = new Set(
            this.existingMembers().map(member => member.userId)
        );

        return this.users().filter(user =>
            user.isActive &&
            !existingIds.has(user.id)
        );

    });

    filteredUsers = computed(() => {

        const search = this.searchText()
            .trim()
            .toLowerCase();

        return this.availableUsers().filter(user => {

            const fullName =
                `${user.firstName} ${user.lastName}`
                    .toLowerCase();

            return !search ||
                fullName.includes(search) ||
                user.email.toLowerCase().includes(search);

        });

    });

    selectedUser = computed(() =>

        this.availableUsers().find(user =>
            user.id === this.selectedUserId()
        ) ?? null

    );

    canSubmit = computed(() => {

        const user = this.selectedUser();

        const role = this.selectedRole();

        const validRole =
            role === ProjectMemberRole.Member ||
            role === ProjectMemberRole.ProjectManager;

        return user !== null &&
            validRole &&
            !this.isLoadingUsers() &&
            !this.usersError() &&
            !this.isSubmitting();

    });

    // ==============================
    // Initialization
    // ==============================

    ngOnInit(): void {

        this.getUsers();

    }

    // ==============================
    // Load Active Users
    // ==============================

    getUsers(): void {

        if (this.isLoadingUsers() || this.isSubmitting()) {
            return;
        }

        this.isLoadingUsers.set(true);

        this.usersError.set('');

        this.users.set([]);

        this.selectedUserId.set(null);

        this.loadUsersPage(1)
            .pipe(

                expand(response =>

                    response.hasNextPage
                        ? this.loadUsersPage(
                            response.pageNumber + 1
                        )
                        : EMPTY

                ),

                reduce(
                    (users, response) => [
                        ...users,
                        ...response.items
                    ],
                    [] as User[]
                ),

                takeUntilDestroyed(this._destroyRef),

                finalize(() =>
                    this.isLoadingUsers.set(false)
                )

            )
            .subscribe({

                next: users => {

                    this.users.set(users);

                },

                error: (error: HttpErrorResponse) => {

                    this.usersError.set(
                        this.getErrorMessage(
                            error,
                            'Unable to load users.'
                        )
                    );

                }

            });

    }

    private loadUsersPage(pageNumber: number) {

        return this._usersService.getByCriteria({

            isActive: true,

            pageNumber: pageNumber,

            pageSize: 100,

            sortBy: 'Id',

            sortDescending: false

        });

    }

    // ==============================
    // Select User
    // ==============================

    selectUser(user: User): void {

        if (this.isSubmitting()) {
            return;
        }

        this.selectedUserId.set(user.id);

        this.errorMessage.set('');

        if (
            user.role !== 'Manager' &&
            user.role !== 'Admin'
        ) {

            this.selectedRole.set(
                ProjectMemberRole.Member
            );

        }

    }

    canSelectRole(role: ProjectMemberRole): boolean {

        if (role === ProjectMemberRole.Member) {
            return true;
        }

        const user = this.selectedUser();

        return user?.role === 'Manager' ||
            user?.role === 'Admin';

    }

    // ==============================
    // Add Project Member
    // ==============================

    addMember(): void {

        if (!this.canSubmit()) {
            return;
        }

        const user = this.selectedUser();

        if (!user) {
            return;
        }

        if (!this.canSelectRole(this.selectedRole())) {

            this.errorMessage.set(
                'The selected user is not eligible for this project role.'
            );

            return;

        }

        const request: AddProjectMember = {

            userId: user.id,

            role: this.selectedRole()

        };

        this.isSubmitting.set(true);

        this.errorMessage.set('');

        this._projectMembersService
            .add(this.projectId(), request)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() =>
                    this.isSubmitting.set(false)
                )

            )
            .subscribe({

                next: response => {

                    this.memberAdded.emit(response);

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(
                            error,
                            'Unable to add project member.'
                        )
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

    getFullName(user: User): string {

        return `${user.firstName} ${user.lastName}`;

    }

    getInitials(user: User): string {

        return (
            (user.firstName?.charAt(0) ?? '') +
            (user.lastName?.charAt(0) ?? '')
        ).toUpperCase();

    }

    private getErrorMessage(
        error: HttpErrorResponse,
        fallback: string
    ): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (error.status === 403) {

            return 'You do not have permission to perform this action.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.status === 404) {

            return 'The requested resource was not found.';

        }

        if (error.status === 409) {

            return 'This user may already be a project member.';

        }

        return fallback;

    }

}