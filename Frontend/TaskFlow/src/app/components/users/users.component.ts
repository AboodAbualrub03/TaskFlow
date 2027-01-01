import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { finalize } from 'rxjs';

import { UsersService } from '../../services/users.service';
import { DashboardService } from '../../services/dashboard.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

import { User, UserSearch } from '../../interfaces/user.interface';
import { List } from '../../interfaces/list.interface';
import { UserStatistics } from '../../interfaces/dashboard.interface';
import { UserRole } from '../../enums/user-role.enum';

import { CreateUserComponent } from './create-user/create-user.component';
import { EditUserComponent } from './edit-user/edit-user.component';
import { UserActionsComponent } from './user-actions/user-actions.component';
import { ChangeRoleComponent } from './change-role/change-role.component';
import { ChangeStatusComponent } from './change-status/change-status.component';

@Component({
    selector: 'app-users',
    imports: [
        FormsModule,
        DatePipe,
        CreateUserComponent,
        EditUserComponent,
        UserActionsComponent,
        ChangeRoleComponent,
        ChangeStatusComponent
    ],
    templateUrl: './users.component.html',
    styleUrl: './users.component.scss'
})
export class UsersComponent implements OnInit {

    private _usersService = inject(UsersService);
    private _dashboardService = inject(DashboardService);
    private _authService = inject(AuthService);
    private _toastService = inject(ToastService);

    users = signal<User[]>([]);

    pagination = signal<List<User> | null>(null);

    isLoading = signal(false);

    errorMessage = signal('');

    // Modals

    isCreateUserOpen = signal(false);

    selectedUser = signal<User | null>(null);

    roleUser = signal<User | null>(null);

    statusUser = signal<User | null>(null);

    // More Actions

    openedActionsUserId = signal<number | null>(null);

    // User Statistics

    statistics = signal<UserStatistics | null>(null);

    isStatisticsLoading = signal(false);

    statisticsError = signal('');

    searchObj: UserSearch = this.defaultSearch();

    roles = [
        { value: UserRole.Admin, label: 'Admin' },
        { value: UserRole.Manager, label: 'Manager' },
        { value: UserRole.Employee, label: 'Employee' }
    ];

    statuses = [
        { value: true, label: 'Active' },
        { value: false, label: 'Inactive' }
    ];

    pageSizes = [5, 10, 20, 50];

    // Default Search

    private defaultSearch(): UserSearch {

        return {
            search: '',
            role: undefined,
            isActive: undefined,
            pageNumber: 1,
            pageSize: 10,
            sortBy: 'CreatedAt',
            sortDescending: true
        };

    }

    ngOnInit(): void {

        this.getUsers();

        this.getStatistics();

    }

    // Get Statistics

    getStatistics() {

        if (this.isStatisticsLoading()) {
            return;
        }

        this.isStatisticsLoading.set(true);

        this.statisticsError.set('');

        this._dashboardService.getDashboard()
            .pipe(
                finalize(() => {
                    this.isStatisticsLoading.set(false);
                })
            )
            .subscribe({

                next: response => {

                    this.statistics.set(
                        response.userStatistics
                    );

                    if (!response.userStatistics) {

                        this.statisticsError.set(
                            'User statistics are unavailable.'
                        );

                    }

                },

                error: () => {

                    this.statisticsError.set(
                        'Unable to load user statistics.'
                    );

                }

            });

    }

    // Get Users

    getUsers() {

        if (this.isLoading()) {
            return;
        }

        this.closeActions();

        this.isLoading.set(true);

        this.errorMessage.set('');

        this._usersService.getByCriteria(this.searchObj)
            .pipe(
                finalize(() => {
                    this.isLoading.set(false);
                })
            )
            .subscribe({

                next: response => {

                    this.users.set(response.items);

                    this.pagination.set(response);

                },

                error: () => {

                    this.errorMessage.set(
                        'Unable to load users. Please try again.'
                    );

                }

            });

    }

    // Search

    search() {

        if (this.isLoading()) {
            return;
        }

        this.searchObj.pageNumber = 1;

        this.getUsers();

    }

    // Reset Filters

    resetFilters() {

        if (this.isLoading()) {
            return;
        }

        this.searchObj = this.defaultSearch();

        this.getUsers();

    }

    // Pagination

    changePage(pageNumber: number) {

        const page = this.pagination();

        if (
            this.isLoading() ||
            !page ||
            pageNumber < 1 ||
            pageNumber > page.totalPages
        ) {
            return;
        }

        this.searchObj.pageNumber = pageNumber;

        this.getUsers();

    }

    previousPage() {

        this.changePage(
            (this.searchObj.pageNumber ?? 1) - 1
        );

    }

    nextPage() {

        this.changePage(
            (this.searchObj.pageNumber ?? 1) + 1
        );

    }

    changePageSize(pageSize: number) {

        if (this.isLoading()) {
            return;
        }

        this.searchObj.pageSize = pageSize;

        this.search();

    }

    // Sorting

    sortBy(field: string) {

        if (this.isLoading()) {
            return;
        }

        if (this.searchObj.sortBy === field) {

            this.searchObj.sortDescending =
                !this.searchObj.sortDescending;

        } else {

            this.searchObj.sortBy = field;

            this.searchObj.sortDescending = false;

        }

        this.search();

    }

    // User Initials

    getInitials(user: User): string {

        return (
            user.firstName.charAt(0) +
            user.lastName.charAt(0)
        ).toUpperCase();

    }

    getFirstItem(): number {

        const page = this.pagination();

        return !page || !page.items.length
            ? 0
            : (page.pageNumber - 1) * page.pageSize + 1;

    }

    getLastItem(): number {

        const page = this.pagination();

        return !page || !page.items.length
            ? 0
            : this.getFirstItem() + page.items.length - 1;

    }

    // Check Open Modals

    modalOpen(): boolean {

        return (
            this.isCreateUserOpen() ||
            !!this.selectedUser() ||
            !!this.roleUser() ||
            !!this.statusUser()
        );

    }

    // Create User

    openCreateUser() {

        if (
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.closeActions();

        this.isCreateUserOpen.set(true);

    }

    closeCreateUser() {

        this.isCreateUserOpen.set(false);

    }

    onUserCreated(user: User) {

        this.closeCreateUser();

        this._toastService.success(
            `${user.firstName} ${user.lastName} was created successfully.`
        );

        this.resetFilters();

        this.getStatistics();

    }

    // Edit User

    openEditUser(user: User) {

        if (
            this.isLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.closeActions();

        this.selectedUser.set(user);

    }

    closeEditUser() {

        this.selectedUser.set(null);

    }

    onUserUpdated() {

        this.closeEditUser();

        this._toastService.success(
            'User information was updated successfully.'
        );

        this.search();

    }

    // More Actions

    toggleActions(userId: number) {

        if (
            this.isLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.openedActionsUserId.update(
            id => id === userId ? null : userId
        );

    }

    closeActions() {

        this.openedActionsUserId.set(null);

    }

    // Change User Role

    openChangeRole(user: User) {

        this.closeActions();

        if (
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        const session = this._authService.getSession();

        if (!session) {

            this._toastService.error(
                'Your session is unavailable. Please sign in again.'
            );

            return;

        }

        if (session.userId === user.id) {

            this._toastService.warning(
                'You cannot change your own role from this page.'
            );

            return;

        }

        this.roleUser.set(user);

    }

    closeChangeRole() {

        this.roleUser.set(null);

    }

    onRoleChanged() {

        this.closeChangeRole();

        this._toastService.success(
            'User role was updated successfully.'
        );

        this.search();

        this.getStatistics();

    }

    // Change User Status

    openChangeStatus(user: User) {

        this.closeActions();

        if (
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        const session = this._authService.getSession();

        if (!session) {

            this._toastService.error(
                'Your session is unavailable. Please sign in again.'
            );

            return;

        }

        if (session.userId === user.id) {

            this._toastService.warning(
                'You cannot change your own account status.'
            );

            return;

        }

        this.statusUser.set(user);

    }

    closeChangeStatus() {

        this.statusUser.set(null);

    }

    onStatusChanged(isActive: boolean) {

        const user = this.statusUser();

        this.closeChangeStatus();

        const fullName = user
            ? `${user.firstName} ${user.lastName}`
            : 'User';

        this._toastService.success(
            isActive
                ? `${fullName} was activated successfully.`
                : `${fullName} was deactivated successfully.`
        );

        this.search();

        this.getStatistics();

    }

}
