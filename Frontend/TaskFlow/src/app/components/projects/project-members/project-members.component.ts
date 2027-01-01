import {
    Component,
    inject,
    input,
    output,
    signal,
    computed,
    effect,
    untracked
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { ProjectMembersService } from '../../../services/project-members.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

import { ProjectMember } from '../../../interfaces/project-member.interface';

import { AddProjectMemberComponent } from './add-project-member/add-project-member.component';

import { ProjectMemberActionsComponent } from './project-member-actions/project-member-actions.component';

import { ChangeProjectMemberRoleComponent } from './change-project-member-role/change-project-member-role.component';

import { RemoveProjectMemberComponent } from './remove-project-member/remove-project-member.component';

@Component({
    selector: 'app-project-members',
    imports: [
        FormsModule,
        DatePipe,
        AddProjectMemberComponent,
        ProjectMemberActionsComponent,
        ChangeProjectMemberRoleComponent,
        RemoveProjectMemberComponent
    ],
    templateUrl: './project-members.component.html',
    styleUrl: './project-members.component.scss'
})
export class ProjectMembersComponent {

    private _projectMembersService = inject(ProjectMembersService);

    private _authService = inject(AuthService);

    private _toastService = inject(ToastService);

    private reloadVersion = signal(0);

    // ==============================
    // Inputs & Outputs
    // ==============================

    projectId = input.required<number>();

    membersCountChanged = output<number>();

    // ==============================
    // Permissions
    // ==============================

    isAdmin = this._authService.getRole() === 'Admin';

    // ==============================
    // State
    // ==============================

    members = signal<ProjectMember[]>([]);

    isLoading = signal(false);

    errorMessage = signal('');

    searchText = signal('');

    selectedRole = signal('All');

    selectedStatus = signal('All');

    isAddMemberOpen = signal(false);

    openedActionsUserId = signal<number | null>(null);

    selectedChangeRoleMember = signal<ProjectMember | null>(null);

    selectedRemoveMember = signal<ProjectMember | null>(null);

    modalOpen = computed(() =>

        this.isAddMemberOpen() ||

        this.selectedChangeRoleMember() !== null ||

        this.selectedRemoveMember() !== null

    );

    roles = [
        { value: 'All', label: 'All roles' },
        { value: 'ProjectManager', label: 'Project Manager' },
        { value: 'Member', label: 'Member' }
    ];

    statuses = [
        { value: 'All', label: 'All statuses' },
        { value: 'Active', label: 'Active' },
        { value: 'Inactive', label: 'Inactive' }
    ];

    // ==============================
    // Statistics
    // ==============================

    totalMembers = computed(() =>
        this.members().length
    );

    activeMembers = computed(() =>
        this.members().filter(member =>
            member.isActive
        ).length
    );

    projectManagers = computed(() =>
        this.members().filter(member =>
            member.projectRole === 'ProjectManager'
        ).length
    );

    inactiveMembers = computed(() =>
        this.members().filter(member =>
            !member.isActive
        ).length
    );

    activeProjectManagers = computed(() =>
        this.members().filter(member =>
            member.isActive &&
            member.projectRole === 'ProjectManager'
        ).length
    );

    // ==============================
    // Search & Filters
    // ==============================

    filteredMembers = computed(() => {

        const search = this.searchText()
            .trim()
            .toLowerCase();

        const role = this.selectedRole();

        const status = this.selectedStatus();

        return this.members().filter(member => {

            const fullName =
                `${member.firstName} ${member.lastName}`
                    .toLowerCase();

            const matchesSearch =
                !search ||
                fullName.includes(search) ||
                member.email.toLowerCase().includes(search);

            const matchesRole =
                role === 'All' ||
                member.projectRole === role;

            const matchesStatus =
                status === 'All' ||
                (status === 'Active' && member.isActive) ||
                (status === 'Inactive' && !member.isActive);

            return matchesSearch &&
                matchesRole &&
                matchesStatus;

        });

    });

    // ==============================
    // Constructor
    // ==============================

    constructor() {

        effect(onCleanup => {

            const id = this.projectId();

            this.reloadVersion();

            const subscription = untracked(() => {

                this.members.set([]);

                this.closeAddMember();

                this.closeChangeRole();

                this.closeRemoveMember();

                this.closeActions();

                this.resetFilters();

                return this.getMembers(id);

            });

            onCleanup(() => subscription.unsubscribe());

        });

    }

    // ==============================
    // Get Project Members
    // ==============================

    private getMembers(projectId: number) {

        this.isLoading.set(true);

        this.errorMessage.set('');

        return this._projectMembersService
            .getAll(projectId)
            .pipe(
                finalize(() =>
                    this.isLoading.set(false)
                )
            )
            .subscribe({

                next: response => {

                    this.members.set(response);

                    // Synchronize parent statistics

                    this.membersCountChanged.emit(
                        response.length
                    );

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Refresh Members
    // ==============================

    reloadMembers(): void {

        if (
            this.isLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.closeActions();

        this.reloadVersion.update(value => value + 1);

    }

    // ==============================
    // Add Member Modal
    // ==============================

    openAddMember(): void {

        if (
            !this.isAdmin ||
            this.isLoading() ||
            this.errorMessage() ||
            this.modalOpen()
        ) {
            return;
        }

        this.closeActions();

        this.isAddMemberOpen.set(true);

    }

    closeAddMember(): void {

        this.isAddMemberOpen.set(false);

    }

    onMemberAdded(member: ProjectMember): void {

        this.closeAddMember();

        const fullName = this.getFullName(member);

        this._toastService.success(
            `${fullName} added to the project successfully.`
        );

        this.reloadMembers();

    }

    // ==============================
    // Member Actions
    // ==============================

    toggleActions(userId: number): void {

        if (
            !this.isAdmin ||
            this.isLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.openedActionsUserId.update(currentId =>
            currentId === userId
                ? null
                : userId
        );

    }

    closeActions(): void {

        this.openedActionsUserId.set(null);

    }

    // ==============================
    // Member Permissions
    // ==============================

    isLastActiveProjectManager(
        member: ProjectMember
    ): boolean {

        return member.isActive &&
            member.projectRole === 'ProjectManager' &&
            this.activeProjectManagers() <= 1;

    }

    canChangeMemberRole(
        member: ProjectMember
    ): boolean {

        return this.isAdmin &&
            member.isActive &&
            !this.isLastActiveProjectManager(member);

    }

    canRemoveMember(
        member: ProjectMember
    ): boolean {

        return this.isAdmin &&
            !this.isLastActiveProjectManager(member);

    }

    // ==============================
    // Change Member Role Modal
    // ==============================

    openChangeRole(member: ProjectMember): void {

        if (
            !this.canChangeMemberRole(member) ||
            this.isLoading() ||
            this.modalOpen() ||
            this.errorMessage()
        ) {
            return;
        }

        this.closeActions();

        this.selectedChangeRoleMember.set(member);

    }

    closeChangeRole(): void {

        this.selectedChangeRoleMember.set(null);

    }

    onMemberRoleUpdated(): void {

        const member = this.selectedChangeRoleMember();

        if (!member) {
            return;
        }

        const fullName = this.getFullName(member);

        this.closeChangeRole();

        this._toastService.success(
            `${fullName}'s project role updated successfully.`
        );

        this.reloadMembers();

    }

    // ==============================
    // Remove Member Modal
    // ==============================

    openRemoveMember(member: ProjectMember): void {

        if (
            !this.canRemoveMember(member) ||
            this.isLoading() ||
            this.modalOpen() ||
            this.errorMessage()
        ) {
            return;
        }

        this.closeActions();

        this.selectedRemoveMember.set(member);

    }

    closeRemoveMember(): void {

        this.selectedRemoveMember.set(null);

    }

    onMemberRemoved(userId: number): void {

        const member = this.selectedRemoveMember();

        if (!member || member.userId !== userId) {
            return;
        }

        const fullName = this.getFullName(member);

        this.closeRemoveMember();

        this._toastService.success(
            `${fullName} removed from the project successfully.`
        );

        this.reloadMembers();

    }

    // ==============================
    // Search & Filter Events
    // ==============================

    onSearchChange(value: string): void {

        this.closeActions();

        this.searchText.set(value);

    }

    onRoleFilterChange(value: string): void {

        this.closeActions();

        this.selectedRole.set(value);

    }

    onStatusFilterChange(value: string): void {

        this.closeActions();

        this.selectedStatus.set(value);

    }

    // ==============================
    // Helpers
    // ==============================

    resetFilters(): void {

        this.closeActions();

        this.searchText.set('');

        this.selectedRole.set('All');

        this.selectedStatus.set('All');

    }

    getFullName(member: ProjectMember): string {

        return `${member.firstName} ${member.lastName}`;

    }

    getInitials(member: ProjectMember): string {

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

            return 'You do not have permission to view project members.';

        }

        if (error.status === 404) {

            return 'Project not found or unavailable.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        return 'Unable to load project members. Please try again.';

    }

}