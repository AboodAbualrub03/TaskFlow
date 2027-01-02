import {
    Component,
    inject,
    signal,
    OnInit,
    DestroyRef,
    HostListener
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
    Subject,
    switchMap,
    catchError,
    finalize,
    forkJoin,
    of,
    map,
    EMPTY
} from 'rxjs';

// ==============================
// Services
// ==============================

import { TasksService } from '../../services/tasks.service';
import { DashboardService } from '../../services/dashboard.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';
import { ProjectMembersService } from '../../services/project-members.service';

// ==============================
// Components
// ==============================

import { CreateTaskComponent } from './create-task/create-task.component';
import { TaskActionsComponent } from './task-actions/task-actions.component';
import { EditTaskComponent } from './edit-task/edit-task.component';
import { AssignTaskComponent } from './assign-task/assign-task.component';
import { UpdateTaskStatusComponent } from './update-task-status/update-task-status.component';
import { DeleteTaskComponent } from './delete-task/delete-task.component';

// ==============================
// Interfaces
// ==============================

import { Task, TaskSearch } from '../../interfaces/task.interface';
import { List } from '../../interfaces/list.interface';
import { TaskStatistics } from '../../interfaces/dashboard.interface';
import { ProjectMember } from '../../interfaces/project-member.interface';

// ==============================
// Enums
// ==============================

import { TaskStatus } from '../../enums/task-status.enum';
import { TaskPriority } from '../../enums/task-priority.enum';
import { Router } from '@angular/router';
@Component({
    selector: 'app-tasks',
    imports: [
        FormsModule,
        DatePipe,
        CreateTaskComponent,
        TaskActionsComponent,
        EditTaskComponent,
        AssignTaskComponent,
        UpdateTaskStatusComponent,
        DeleteTaskComponent
    ],
    templateUrl: './tasks.component.html',
    styleUrl: './tasks.component.scss'
})
export class Tasks implements OnInit {

    // ==============================
    // Dependency Injection
    // ==============================

    private _tasksService = inject(TasksService);

    private _dashboardService = inject(DashboardService);

    private _authService = inject(AuthService);

    private _toastService = inject(ToastService);

    private _projectMembersService = inject(ProjectMembersService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Request Subjects
    // ==============================

    private taskRequests = new Subject<TaskSearch>();

    private statisticsRequests = new Subject<void>();

    private permissionRequests = new Subject<Task[]>();

    private _router = inject(Router);

    // ==============================
    // User Roles
    // ==============================

    isAdmin = this._authService.getRole() === 'Admin';

    isManager = this._authService.getRole() === 'Manager';

    isEmployee = this._authService.getRole() === 'Employee';

    get canCreateTask(): boolean {

        return this.isAdmin || this.isManager;

    }

    // ==============================
    // Tasks State
    // ==============================

    tasks = signal<Task[]>([]);

    pagination = signal<List<Task> | null>(null);

    statistics = signal<TaskStatistics | null>(null);

    // ==============================
    // Loading State
    // ==============================

    isLoading = signal(false);

    isStatisticsLoading = signal(false);

    isPermissionsLoading = signal(false);

    isEditTaskLoading = signal(false);

    isAssignTaskLoading = signal(false);

    isUpdateStatusLoading = signal(false);

    isDeleteTaskLoading = signal(false);

    // ==============================
    // Error State
    // ==============================

    errorMessage = signal('');

    statisticsError = signal('');

    permissionsError = signal('');

    // ==============================
    // Modal State
    // ==============================

    isCreateTaskOpen = signal(false);

  

    selectedEditTask = signal<Task | null>(null);

    selectedAssignTask = signal<Task | null>(null);

    selectedStatusTask = signal<Task | null>(null);

    selectedDeleteTask = signal<Task | null>(null);

    // ==============================
    // Actions State
    // ==============================

    openedActionsTaskId = signal<number | null>(null);

    // ==============================
    // Permissions State
    // ==============================

    managedProjectIds = signal<number[]>([]);

    // ==============================
    // Search & Filters
    // ==============================

    searchObj: TaskSearch = {
        search: '',
        status: undefined,
        priority: undefined,
        isAssigned: undefined,
        isOverdue: undefined,
        pageNumber: 1,
        pageSize: 10,
        sortBy: 'CreatedAt',
        sortDescending: true
    };

    // ==============================
    // Filter Options
    // ==============================

    statuses = [
        {
            value: TaskStatus.Todo,
            label: 'To Do'
        },
        {
            value: TaskStatus.InProgress,
            label: 'In Progress'
        },
        {
            value: TaskStatus.InReview,
            label: 'In Review'
        },
        {
            value: TaskStatus.Completed,
            label: 'Completed'
        }
    ];

    priorities = [
        {
            value: TaskPriority.Low,
            label: 'Low'
        },
        {
            value: TaskPriority.Medium,
            label: 'Medium'
        },
        {
            value: TaskPriority.High,
            label: 'High'
        },
        {
            value: TaskPriority.Urgent,
            label: 'Urgent'
        }
    ];

    assignmentOptions = [
        {
            value: true,
            label: 'Assigned'
        },
        {
            value: false,
            label: 'Unassigned'
        }
    ];

    deadlineOptions = [
        {
            value: true,
            label: 'Overdue'
        },
        {
            value: false,
            label: 'Not overdue'
        }
    ];

    sortOptions = [
        {
            value: 'CreatedAt',
            label: 'Created date'
        },
        {
            value: 'Title',
            label: 'Task title'
        },
        {
            value: 'Status',
            label: 'Status'
        },
        {
            value: 'Priority',
            label: 'Priority'
        },
        {
            value: 'DueDate',
            label: 'Due date'
        }
    ];

    pageSizes = [5, 10, 20, 50];

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this.initializePermissionsLoader();

        this.initializeTasksLoader();

        this.initializeStatisticsLoader();

        this.getTasks();

        this.getStatistics();

    }

    // ==============================
    // Project Management Permission
    // ==============================

    canManageProject(projectId: number): boolean {

        if (this.isAdmin) {
            return true;
        }

        return (

            this.isManager &&

            !this.isPermissionsLoading() &&

            this.managedProjectIds().includes(projectId)

        );

    }

    // ==============================
    // Edit Task Permission
    // ==============================

    canEditTask(task: Task): boolean {

        if (!this.canManageProject(task.projectId)) {
            return false;
        }

        if (
            task.status !== 'Todo' &&
            task.status !== 'InProgress'
        ) {
            return false;
        }

        if (
            task.status === 'InProgress' &&
            task.assignedToUserId === null
        ) {
            return false;
        }

        return true;

    }

    // ==============================
    // Assign Task Permission
    // ==============================

    canAssignTask(task: Task): boolean {

        if (!this.canManageProject(task.projectId)) {
            return false;
        }

        return (

            task.status === 'Todo' ||

            task.status === 'InProgress'

        );

    }

    // ==============================
    // Update Task Status Permission
    // ==============================

    canUpdateTaskStatus(task: Task): boolean {

        const currentUser = this._authService.getSession();

        if (!currentUser) {
            return false;
        }

        const canManage =
            this.canManageProject(task.projectId);

        const isAssigned =
            task.assignedToUserId === currentUser.userId;

        switch (task.status) {

            case 'Todo':

            case 'InProgress':

                return canManage || isAssigned;

            case 'InReview':

            case 'Completed':

                return canManage;

            default:

                return false;

        }

    }

    // ==============================
// Delete Task Permission
// ==============================

canDeleteTask(task: Task): boolean {

    return this.canManageProject(task.projectId);

}

    // ==============================
    // Permissions Loader
    // ==============================

    private initializePermissionsLoader(): void {

        this.permissionRequests
            .pipe(

                switchMap(tasks => {

                    this.managedProjectIds.set([]);

                    this.permissionsError.set('');

                    this.isPermissionsLoading.set(false);

                    if (!this.isManager) {
                        return of<number[]>([]);
                    }

                    const currentUser =
                        this._authService.getSession();

                    if (!currentUser) {

                        this.permissionsError.set(
                            'Unable to identify the current user.'
                        );

                        return of<number[]>([]);

                    }

                    const projectIds = [
                        ...new Set(
                            tasks.map(task => task.projectId)
                        )
                    ];

                    if (projectIds.length === 0) {
                        return of<number[]>([]);
                    }

                    this.isPermissionsLoading.set(true);

                    const requests = projectIds.map(projectId =>

                        this._projectMembersService
                            .getAll(projectId)
                            .pipe(

                                catchError(() => {

                                    this.permissionsError.set(
                                        'Some project permissions could not be loaded.'
                                    );

                                    return of<ProjectMember[]>([]);

                                })

                            )

                    );

                    return forkJoin(requests)
                        .pipe(

                            map(results =>

                                projectIds.filter(
                                    (_, index) =>

                                        results[index].some(member =>

                                            member.userId === currentUser.userId &&

                                            member.isActive &&

                                            member.projectRole === 'ProjectManager'

                                        )

                                )

                            ),

                            finalize(() => {

                                this.isPermissionsLoading.set(false);

                            })

                        );

                }),

                takeUntilDestroyed(this._destroyRef)

            )
            .subscribe(projectIds => {

                this.managedProjectIds.set(projectIds);

            });

    }

    // ==============================
    // Load Task Permissions
    // ==============================

    private loadTaskPermissions(tasks: Task[]): void {

        this.permissionRequests.next(tasks);

    }

    // ==============================
    // Tasks Loader
    // ==============================

    private initializeTasksLoader(): void {

        this.taskRequests
            .pipe(

                switchMap(criteria => {

                    this.isLoading.set(true);

                    this.errorMessage.set('');

                    // Cancel previous permission requests
                    // and clear old permissions.

                    this.loadTaskPermissions([]);

                    return this._tasksService
                        .getByCriteria(criteria)
                        .pipe(

                            catchError((error: HttpErrorResponse) => {

                                this.tasks.set([]);

                                this.pagination.set(null);

                                this.loadTaskPermissions([]);

                                this.errorMessage.set(
                                    this.getErrorMessage(error)
                                );

                                return EMPTY;

                            }),

                            finalize(() => {

                                this.isLoading.set(false);

                            })

                        );

                }),

                takeUntilDestroyed(this._destroyRef)

            )
            .subscribe(response => {

                this.tasks.set(response.items);

                this.pagination.set(response);

                this.loadTaskPermissions(response.items);

            });

    }

    // ==============================
    // Get Tasks
    // ==============================

    getTasks(): void {

        this.closeActions();

        this.taskRequests.next({

            ...this.searchObj,

            search: this.searchObj.search?.trim()

        });

    }

    // ==============================
    // Statistics Loader
    // ==============================

    private initializeStatisticsLoader(): void {

        this.statisticsRequests
            .pipe(

                switchMap(() => {

                    this.isStatisticsLoading.set(true);

                    this.statisticsError.set('');

                    return this._dashboardService
                        .getDashboard()
                        .pipe(

                            catchError((error: HttpErrorResponse) => {

                                this.statistics.set(null);

                                this.statisticsError.set(
                                    this.getErrorMessage(error)
                                );

                                return EMPTY;

                            }),

                            finalize(() => {

                                this.isStatisticsLoading.set(false);

                            })

                        );

                }),

                takeUntilDestroyed(this._destroyRef)

            )
            .subscribe(response => {

                this.statistics.set(response.taskStatistics);

            });

    }

    // ==============================
    // Get Statistics
    // ==============================

    getStatistics(): void {

        this.closeActions();

        this.statisticsRequests.next();

    }

    // ==============================
    // Refresh Page
    // ==============================

    refresh(): void {

        if (

            this.isLoading() ||

            this.isStatisticsLoading() ||

            this.modalOpen()

        ) {
            return;
        }

        this.closeActions();

        this.getTasks();

        this.getStatistics();

    }

// ==============================
// Modal Management
// ==============================

modalOpen(): boolean {

    return (

        this.isCreateTaskOpen() ||

        this.selectedEditTask() !== null ||

        this.selectedAssignTask() !== null ||

        this.selectedStatusTask() !== null ||

        this.selectedDeleteTask() !== null ||

        this.isEditTaskLoading() ||

        this.isAssignTaskLoading() ||

        this.isUpdateStatusLoading() ||

        this.isDeleteTaskLoading()

    );

}

    // ==============================
    // Create Task
    // ==============================

    openCreateTask(): void {

        if (

            !this.canCreateTask ||

            this.isLoading() ||

            this.isStatisticsLoading() ||

            this.modalOpen()

        ) {
            return;
        }

        this.closeActions();

        this.isCreateTaskOpen.set(true);

    }

    closeCreateTask(): void {

        this.isCreateTaskOpen.set(false);

    }

    onTaskCreated(task: Task): void {

        this.closeCreateTask();

        this._toastService.success(
            `Task "${task.title}" created successfully.`
        );

        this.resetFilters();

        this.getStatistics();

    }

    // ==============================
    // Task Actions Management
    // ==============================

    toggleActions(taskId: number): void {

        if (

            this.isLoading() ||

            this.isStatisticsLoading() ||

            this.isPermissionsLoading() ||

            this.modalOpen()

        ) {
            return;
        }

        if (!this.tasks().some(task => task.id === taskId)) {
            return;
        }

        if (this.openedActionsTaskId() === taskId) {

            this.closeActions();

            return;

        }

        this.openedActionsTaskId.set(taskId);

    }

    closeActions(): void {

        this.openedActionsTaskId.set(null);

    }

    // ==============================
    // Close Actions On Resize
    // ==============================

    @HostListener('window:resize')
    onWindowResize(): void {

        this.closeActions();

    }

   // ==============================
// View Task Details
// ==============================

openViewTask(task: Task): void {

    if (
        this.isLoading() ||
        this.modalOpen()
    ) {
        return;
    }

    this.closeActions();

    this._router.navigate(['/tasks', task.id]);

}
  

    // ==============================
    // Open Edit Task
    // ==============================

    openEditTask(task: Task): void {

        if (

            this.isLoading() ||

            this.isStatisticsLoading() ||

            this.isPermissionsLoading() ||

            this.modalOpen() ||

            !this.canEditTask(task)

        ) {
            return;
        }

        this.closeActions();

        this.isEditTaskLoading.set(true);

        // Retrieve the latest task information
        // before opening the edit modal.

        this._tasksService
            .getById(task.id)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isEditTaskLoading.set(false);

                })

            )
            .subscribe({

                next: response => {

                    if (!this.canEditTask(response)) {

                        this._toastService.warning(
                            'This task cannot be edited.'
                        );

                        this.getTasks();

                        return;

                    }

                    this.selectedEditTask.set(response);

                },

                error: (error: HttpErrorResponse) => {

                    this._toastService.error(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Close Edit Task
    // ==============================

    closeEditTask(): void {

        this.selectedEditTask.set(null);

    }

    // ==============================
    // Task Updated Successfully
    // ==============================

    onTaskUpdated(): void {

        this.closeEditTask();

        this._toastService.success(
            'Task updated successfully.'
        );

        this.searchObj.pageNumber = 1;

        this.getTasks();

        this.getStatistics();

    }

    // ==============================
    // Open Assign Task
    // ==============================

    openAssignTask(task: Task): void {

        if (

            this.isLoading() ||

            this.isStatisticsLoading() ||

            this.isPermissionsLoading() ||

            this.modalOpen() ||

            !this.canAssignTask(task)

        ) {
            return;
        }

        this.closeActions();

        this.isAssignTaskLoading.set(true);

        // Retrieve the latest task information
        // before opening the assignment modal.

        this._tasksService
            .getById(task.id)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isAssignTaskLoading.set(false);

                })

            )
            .subscribe({

                next: response => {

                    if (!this.canAssignTask(response)) {

                        this._toastService.warning(
                            'This task assignment cannot be changed.'
                        );

                        this.getTasks();

                        this.getStatistics();

                        return;

                    }

                    this.selectedAssignTask.set(response);

                },

                error: (error: HttpErrorResponse) => {

                    this._toastService.error(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Close Assign Task
    // ==============================

    closeAssignTask(): void {

        this.selectedAssignTask.set(null);

    }

    // ==============================
    // Task Assigned Successfully
    // ==============================

    onTaskAssigned(): void {

        this.closeAssignTask();

        this._toastService.success(
            'Task assignment updated successfully.'
        );

        this.searchObj.pageNumber = 1;

        this.getTasks();

        this.getStatistics();

    }

    // ==============================
    // Open Update Task Status
    // ==============================

    openUpdateStatus(task: Task): void {

        if (

            this.isLoading() ||

            this.isStatisticsLoading() ||

            this.isPermissionsLoading() ||

            this.modalOpen() ||

            !this.canUpdateTaskStatus(task)

        ) {
            return;
        }

        this.closeActions();

        this.isUpdateStatusLoading.set(true);

        // Retrieve the latest task information
        // before opening the status modal.

        this._tasksService
            .getById(task.id)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isUpdateStatusLoading.set(false);

                })

            )
            .subscribe({

                next: response => {

                    if (!this.canUpdateTaskStatus(response)) {

                        this._toastService.warning(
                            'You can no longer update this task status.'
                        );

                        this.getTasks();

                        this.getStatistics();

                        return;

                    }

                    this.selectedStatusTask.set(response);

                },

                error: (error: HttpErrorResponse) => {

                    this._toastService.error(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Close Update Task Status
    // ==============================

    closeUpdateStatus(): void {

        this.selectedStatusTask.set(null);

    }

    // ==============================
    // Task Status Updated Successfully
    // ==============================

    onTaskStatusUpdated(): void {

        this.closeUpdateStatus();

        this._toastService.success(
            'Task status updated successfully.'
        );

        this.searchObj.pageNumber = 1;

        this.getTasks();

        this.getStatistics();

    }
        // ==============================
    // Open Delete Task
    // ==============================

    openDeleteTask(task: Task): void {

        if (
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.isPermissionsLoading() ||
            this.modalOpen() ||
            !this.canDeleteTask(task)
        ) {
            return;
        }

        this.closeActions();

        this.isDeleteTaskLoading.set(true);

        // Retrieve the latest task information
        // before opening the delete modal.

        this._tasksService
            .getById(task.id)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isDeleteTaskLoading.set(false);

                })

            )
            .subscribe({

                next: response => {

                    if (!this.canDeleteTask(response)) {

                        this._toastService.warning(
                            'You do not have permission to delete this task.'
                        );

                        this.getTasks();

                        this.getStatistics();

                        return;

                    }

                    this.selectedDeleteTask.set(response);

                },

                error: (error: HttpErrorResponse) => {

                    this._toastService.error(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Close Delete Task
    // ==============================

    closeDeleteTask(): void {

        this.selectedDeleteTask.set(null);

    }

    // ==============================
    // Task Deleted Successfully
    // ==============================

    onTaskDeleted(): void {

        this.closeDeleteTask();

        this._toastService.success(
            'Task deleted successfully.'
        );

        const currentPage =
            this.searchObj.pageNumber ?? 1;

        // Handle deleting the last task
        // on the current page.

        if (
            this.tasks().length === 1 &&
            currentPage > 1
        ) {

            this.searchObj.pageNumber =
                currentPage - 1;

        }

        this.getTasks();

        this.getStatistics();

    }

  // ==============================
// Escape Key
// ==============================

@HostListener('document:keydown.escape')
onEscape(): void {

    this.closeActions();

    // Create, Edit, Assign, Update Status
    // and Delete components manage
    // their own closing behavior.

}

   
  

    // ==============================
    // Search
    // ==============================

    search(): void {

        if (this.modalOpen()) {
            return;
        }

        this.searchObj.pageNumber = 1;

        this.getTasks();

    }

    // ==============================
    // Reset Filters
    // ==============================

    resetFilters(): void {

        if (this.modalOpen()) {
            return;
        }

        this.searchObj = {

            search: '',

            status: undefined,

            priority: undefined,

            isAssigned: undefined,

            isOverdue: undefined,

            pageNumber: 1,

            pageSize: this.searchObj.pageSize ?? 10,

            sortBy: 'CreatedAt',

            sortDescending: true

        };

        this.getTasks();

    }

    // ==============================
    // Sorting
    // ==============================

    toggleSortDirection(): void {

        if (this.modalOpen()) {
            return;
        }

        this.searchObj.sortDescending =
            !(this.searchObj.sortDescending ?? true);

        this.searchObj.pageNumber = 1;

        this.getTasks();

    }

    // ==============================
    // Pagination
    // ==============================

    changePage(pageNumber: number): void {

        const pagination = this.pagination();

        if (

            !pagination ||

            this.isLoading() ||

            this.modalOpen() ||

            pageNumber < 1 ||

            pageNumber > pagination.totalPages ||

            pageNumber === pagination.pageNumber

        ) {
            return;
        }

        this.searchObj.pageNumber = pageNumber;

        this.getTasks();

    }

    previousPage(): void {

        const pagination = this.pagination();

        if (!pagination?.hasPreviousPage) {
            return;
        }

        this.changePage(
            pagination.pageNumber - 1
        );

    }

    nextPage(): void {

        const pagination = this.pagination();

        if (!pagination?.hasNextPage) {
            return;
        }

        this.changePage(
            pagination.pageNumber + 1
        );

    }

    // ==============================
    // Change Page Size
    // ==============================

    changePageSize(pageSize: number): void {

        if (

            !this.pageSizes.includes(pageSize) ||

            this.modalOpen()

        ) {
            return;
        }

        this.searchObj.pageSize = pageSize;

        this.searchObj.pageNumber = 1;

        this.getTasks();

    }

    // ==============================
    // Pagination Information
    // ==============================

    getFirstItem(): number {

        const pagination = this.pagination();

        if (

            !pagination ||

            pagination.totalCount === 0

        ) {
            return 0;
        }

        return (

            (pagination.pageNumber - 1) *

            pagination.pageSize

        ) + 1;

    }

    getLastItem(): number {

        const pagination = this.pagination();

        if (!pagination) {
            return 0;
        }

        return Math.min(

            pagination.pageNumber * pagination.pageSize,

            pagination.totalCount

        );

    }

    // ==============================
    // Status Label
    // ==============================

    getStatusLabel(status: string): string {

        switch (status) {

            case 'Todo':
                return 'To Do';

            case 'InProgress':
                return 'In Progress';

            case 'InReview':
                return 'In Review';

            case 'Completed':
                return 'Completed';

            default:
                return status;

        }

    }

    // ==============================
    // Status CSS Class
    // ==============================

    getStatusClass(status: string): string {

        switch (status) {

            case 'Todo':
                return 'todo';

            case 'InProgress':
                return 'in-progress';

            case 'InReview':
                return 'in-review';

            case 'Completed':
                return 'completed';

            default:
                return 'unknown';

        }

    }

    // ==============================
    // Priority CSS Class
    // ==============================

    getPriorityClass(priority: string): string {

        switch (priority) {

            case 'Low':
                return 'low';

            case 'Medium':
                return 'medium';

            case 'High':
                return 'high';

            case 'Urgent':
                return 'urgent';

            default:
                return 'unknown';

        }

    }

    // ==============================
    // Deadline Helpers
    // ==============================

    isOverdue(task: Task): boolean {

        if (

            !task.dueDate ||

            task.status === 'Completed'

        ) {
            return false;
        }

        return new Date(task.dueDate).getTime() < Date.now();

    }

    // ==============================
    // User Helpers
    // ==============================

    getInitials(name: string | null): string {

        if (!name?.trim()) {
            return '';
        }

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0))
            .join('')
            .toUpperCase();

    }

    // ==============================
    // Error Handling
    // ==============================

    private getErrorMessage(error: HttpErrorResponse): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (error.status === 401) {

            return 'Your session has expired.';

        }

        if (error.status === 403) {

            return 'You do not have permission to access this resource.';

        }

        if (error.status === 404) {

            return 'The requested resource was not found.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.error?.errors) {

            const errors = Object.values(error.error.errors)
                .flat()
                .filter(
                    (value): value is string =>
                        typeof value === 'string'
                );

            if (errors.length > 0) {

                return errors.join(' ');

            }

        }

        return 'Unable to load data. Please try again.';

    }

}