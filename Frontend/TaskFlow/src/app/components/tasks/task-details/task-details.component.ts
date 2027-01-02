
import {
    Component,
    inject,
    signal,
    computed,
    OnInit,
    DestroyRef,
    HostListener
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, switchMap, catchError, of, EMPTY } from 'rxjs';

import { TasksService } from '../../../services/tasks.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { ProjectMembersService } from '../../../services/project-members.service';

import { Task } from '../../../interfaces/task.interface';
import { ProjectMember } from '../../../interfaces/project-member.interface';

import { TaskActionsComponent } from '../task-actions/task-actions.component';
import { EditTaskComponent } from '../edit-task/edit-task.component';
import { AssignTaskComponent } from '../assign-task/assign-task.component';
import { UpdateTaskStatusComponent } from '../update-task-status/update-task-status.component';
import { DeleteTaskComponent } from '../delete-task/delete-task.component';

import { TaskCommentsComponent } from '../task-comments/task-comments.component';

type TaskDetailsTab = 'overview' | 'comments' | 'attachments';

@Component({
    selector: 'app-task-details',
   imports: [
    DatePipe,
    RouterLink,
    TaskActionsComponent,
    EditTaskComponent,
    AssignTaskComponent,
    UpdateTaskStatusComponent,
    DeleteTaskComponent,
    TaskCommentsComponent
  ],
    templateUrl: './task-details.component.html',
    styleUrl: './task-details.component.scss'
})
export class TaskDetailsComponent implements OnInit {

    // ==============================
    // Dependency Injection
    // ==============================

    private _route = inject(ActivatedRoute);
    private _router = inject(Router);
    private _tasksService = inject(TasksService);
    private _authService = inject(AuthService);
    private _toastService = inject(ToastService);
    private _projectMembersService = inject(ProjectMembersService);
    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Task State
    // ==============================

    taskId = signal<number | null>(null);

    task = signal<Task | null>(null);

    isLoading = signal(false);

    errorMessage = signal('');

    private loadVersion = 0;

    // ==============================
    // Project Permissions
    // ==============================

    members = signal<ProjectMember[]>([]);

    isPermissionsLoading = signal(false);

    permissionsError = signal('');

    // ==============================
    // Tabs
    // ==============================

    activeTab = signal<TaskDetailsTab>('overview');

    // ==============================
    // Actions
    // ==============================

    isActionsOpen = signal(false);

    // ==============================
    // Modals
    // ==============================

    selectedEditTask = signal<Task | null>(null);

    selectedAssignTask = signal<Task | null>(null);

    selectedStatusTask = signal<Task | null>(null);

    selectedDeleteTask = signal<Task | null>(null);

    // ==============================
    // Current User
    // ==============================

    private currentUser = this._authService.getSession();

    readonly isAdmin = this.currentUser?.role === 'Admin';

    readonly isManager = this.currentUser?.role === 'Manager';

    readonly isEmployee = this.currentUser?.role === 'Employee';

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this._route.paramMap
            .pipe(
                takeUntilDestroyed(this._destroyRef)
            )
            .subscribe(params => {

                const id = Number(params.get('id'));

                this.closeAllModals();
                this.closeActions();

                this.activeTab.set('overview');

                if (
                    !Number.isSafeInteger(id) ||
                    id <= 0 ||
                    id > 2147483647
                ) {

                    // Invalidate previous requests

                    ++this.loadVersion;

                    // Reset task state

                    this.taskId.set(null);
                    this.task.set(null);
                    this.members.set([]);

                    // Reset loading states

                    this.isLoading.set(false);
                    this.isPermissionsLoading.set(false);

                    // Reset permissions error

                    this.permissionsError.set('');

                    this.errorMessage.set('Invalid task ID.');

                    return;

                }

                this.taskId.set(id);

                this.getTask();

            });

    }

    // ==============================
    // Management Permissions
    // ==============================

    canManageTask = computed(() => {

        if (!this.task() || !this.currentUser) {
            return false;
        }

        if (this.isAdmin) {
            return true;
        }

        if (
            !this.isManager ||
            this.isPermissionsLoading() ||
            this.permissionsError()
        ) {
            return false;
        }

        return this.members().some(member =>

            member.userId === this.currentUser?.userId &&

            member.isActive &&

            member.projectRole === 'ProjectManager'

        );

    });

    // ==============================
    // Assigned Member Permission
    // ==============================

    isAssignedMember = computed(() => {

        const task = this.task();

        if (
            !task ||
            !this.currentUser ||
            this.isPermissionsLoading() ||
            this.permissionsError()
        ) {
            return false;
        }

        if (task.assignedToUserId !== this.currentUser.userId) {
            return false;
        }

        return this.members().some(member =>

            member.userId === this.currentUser?.userId &&

            member.isActive

        );

    });

    // ==============================
    // Edit Permission
    // ==============================

    canEditTask = computed(() => {

        const task = this.task();

        if (!task || !this.canManageTask()) {
            return false;
        }

        if (task.status === 'Todo') {
            return true;
        }

        return (

            task.status === 'InProgress' &&

            task.assignedToUserId !== null

        );

    });

    // ==============================
    // Assignment Permission
    // ==============================

    canAssignTask = computed(() => {

        const task = this.task();

        return !!task &&

            this.canManageTask() &&

            (
                task.status === 'Todo' ||
                task.status === 'InProgress'
            );

    });

    // ==============================
    // Update Status Permission
    // ==============================

    canUpdateTaskStatus = computed(() => {

        const task = this.task();

        if (!task) {
            return false;
        }

        switch (task.status) {

            case 'Todo':
            case 'InProgress':

                return (
                    this.canManageTask() ||
                    this.isAssignedMember()
                );

            case 'InReview':
            case 'Completed':

                return this.canManageTask();

            default:

                return false;

        }

    });

    // ==============================
    // Delete Permission
    // ==============================

    canDeleteTask = computed(() => {

        return !!this.task() && this.canManageTask();

    });

    // ==============================
    // Available Management Actions
    // ==============================

    hasManagementActions = computed(() => {

        return (

            this.canEditTask() ||

            this.canAssignTask() ||

            this.canUpdateTaskStatus() ||

            this.canDeleteTask()

        );

    });

    // ==============================
    // Modal State
    // ==============================

    modalOpen = computed(() => {

        return (

            this.selectedEditTask() !== null ||

            this.selectedAssignTask() !== null ||

            this.selectedStatusTask() !== null ||

            this.selectedDeleteTask() !== null

        );

    });

    // ==============================
    // Load Task
    // ==============================

    getTask(): void {

        const id = this.taskId();

        if (id === null) {
            return;
        }

        const version = ++this.loadVersion;

        this.closeActions();

        this.isLoading.set(true);
        this.isPermissionsLoading.set(false);

        this.errorMessage.set('');
        this.permissionsError.set('');

        this.task.set(null);
        this.members.set([]);

        this._tasksService.getById(id)
            .pipe(

                switchMap(response => {

                    if (
                        version !== this.loadVersion ||
                        this.taskId() !== id
                    ) {
                        return EMPTY;
                    }

                    this.task.set(response);

                    this.isPermissionsLoading.set(true);

                    return this._projectMembersService
                        .getAll(response.projectId)
                        .pipe(

                            catchError((error: HttpErrorResponse) => {

                                if (
                                    version === this.loadVersion &&
                                    this.taskId() === id
                                ) {

                                    this.permissionsError.set(
                                        'Unable to load project permissions. ' +
                                        this.getErrorMessage(error)
                                    );

                                }

                                return of<ProjectMember[]>([]);

                            })

                        );

                }),

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    if (
                        version === this.loadVersion &&
                        this.taskId() === id
                    ) {

                        this.isLoading.set(false);
                        this.isPermissionsLoading.set(false);

                    }

                })

            )
            .subscribe({

                next: members => {

                    if (
                        version === this.loadVersion &&
                        this.taskId() === id
                    ) {

                        this.members.set(members);

                    }

                },

                error: (error: HttpErrorResponse) => {

                    if (
                        version !== this.loadVersion ||
                        this.taskId() !== id
                    ) {
                        return;
                    }

                    this.task.set(null);

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Refresh
    // ==============================

    refresh(): void {

        if (
            this.isLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.getTask();

    }

    // ==============================
    // Navigation
    // ==============================

    backToTasks(): void {

        if (this.modalOpen()) {
            return;
        }

        this._router.navigate(['/tasks']);

    }

    // ==============================
    // Workspace Tabs
    // ==============================

    setActiveTab(tab: TaskDetailsTab): void {

        if (this.modalOpen()) {
            return;
        }

        this.closeActions();

        this.activeTab.set(tab);

    }

    // ==============================
    // Toggle Actions Dropdown
    // ==============================

    toggleActions(taskId?: number): void {

        const task = this.task();

        if (
            !task ||
            this.isLoading() ||
            this.isPermissionsLoading() ||
            this.modalOpen() ||
            !this.hasManagementActions()
        ) {
            return;
        }

        if (
            taskId !== undefined &&
            task.id !== taskId
        ) {
            return;
        }

        this.isActionsOpen.update(value => !value);

    }

    // ==============================
    // Close Actions Dropdown
    // ==============================

    closeActions(): void {

        this.isActionsOpen.set(false);

    }

    // ==============================
    // Close On Escape
    // ==============================

    @HostListener('document:keydown.escape')
    onEscape(): void {

        this.closeActions();

    }

    // ==============================
    // Close On Window Resize
    // ==============================

    @HostListener('window:resize')
    onResize(): void {

        this.closeActions();

    }

    // ==============================
    // Edit Task
    // ==============================

    openEditTask(requestedTask?: Task): void {

        const task = this.task();

        if (
            !task ||
            this.isLoading() ||
            this.isPermissionsLoading() ||
            this.modalOpen() ||
            !this.canEditTask()
        ) {
            return;
        }

        if (
            requestedTask &&
            requestedTask.id !== task.id
        ) {
            return;
        }

        this.closeActions();

        this.selectedEditTask.set(task);

    }

    closeEditTask(): void {

        this.selectedEditTask.set(null);

    }

    onTaskUpdated(): void {

        this.closeEditTask();

        this._toastService.success(
            'Task updated successfully.'
        );

        this.getTask();

    }

    // ==============================
    // Assign & Reassign Task
    // ==============================

    openAssignTask(requestedTask?: Task): void {

        const task = this.task();

        if (
            !task ||
            this.isLoading() ||
            this.isPermissionsLoading() ||
            this.modalOpen() ||
            !this.canAssignTask()
        ) {
            return;
        }

        if (
            requestedTask &&
            requestedTask.id !== task.id
        ) {
            return;
        }

        this.closeActions();

        this.selectedAssignTask.set(task);

    }

    closeAssignTask(): void {

        this.selectedAssignTask.set(null);

    }

    onTaskAssigned(): void {

        this.closeAssignTask();

        this._toastService.success(
            'Task assignment updated successfully.'
        );

        this.getTask();

    }

    // ==============================
    // Update Task Status
    // ==============================

    openUpdateStatus(requestedTask?: Task): void {

        const task = this.task();

        if (
            !task ||
            this.isLoading() ||
            this.isPermissionsLoading() ||
            this.modalOpen() ||
            !this.canUpdateTaskStatus()
        ) {
            return;
        }

        if (
            requestedTask &&
            requestedTask.id !== task.id
        ) {
            return;
        }

        this.closeActions();

        this.selectedStatusTask.set(task);

    }

    closeUpdateStatus(): void {

        this.selectedStatusTask.set(null);

    }

    onTaskStatusUpdated(): void {

        this.closeUpdateStatus();

        this._toastService.success(
            'Task status updated successfully.'
        );

        this.getTask();

    }

    // ==============================
    // Delete Task
    // ==============================

    openDeleteTask(requestedTask?: Task): void {

        const task = this.task();

        if (
            !task ||
            this.isLoading() ||
            this.isPermissionsLoading() ||
            this.modalOpen() ||
            !this.canDeleteTask()
        ) {
            return;
        }

        if (
            requestedTask &&
            requestedTask.id !== task.id
        ) {
            return;
        }

        this.closeActions();

        this.selectedDeleteTask.set(task);

    }

    closeDeleteTask(): void {

        this.selectedDeleteTask.set(null);

    }

    onTaskDeleted(): void {

        this.closeDeleteTask();

        this._toastService.success(
            'Task deleted successfully.'
        );

        this._router.navigate(['/tasks']);

    }

    // ==============================
    // Close All Modals
    // ==============================

    private closeAllModals(): void {

        this.selectedEditTask.set(null);

        this.selectedAssignTask.set(null);

        this.selectedStatusTask.set(null);

        this.selectedDeleteTask.set(null);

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
    // Overdue Task
    // ==============================

    isOverdue(task: Task): boolean {

        if (
            !task.dueDate ||
            task.status === 'Completed'
        ) {
            return false;
        }

        const dueDate = new Date(task.dueDate).getTime();

        return Number.isFinite(dueDate) &&

            dueDate < Date.now();

    }

    // ==============================
    // Remaining Days
    // ==============================

    getRemainingDays(task: Task): number | null {

        if (
            !task.dueDate ||
            task.status === 'Completed'
        ) {
            return null;
        }

        const dueDate = new Date(task.dueDate).getTime();

        if (!Number.isFinite(dueDate)) {
            return null;
        }

        const difference = dueDate - Date.now();

        return Math.max(

            0,

            Math.ceil(
                difference / (1000 * 60 * 60 * 24)
            )

        );

    }

    // ==============================
    // User Initials
    // ==============================

    getInitials(name: string | null): string {

        if (!name?.trim()) {
            return '?';
        }

        return name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part.charAt(0).toUpperCase())
            .join('');

    }

    // ==============================
    // Error Handling
    // ==============================

    private getErrorMessage(error: HttpErrorResponse): string {

        switch (error.status) {

            case 0:

                return 'Unable to connect to the server.';

            case 401:

                return 'Your session has expired. Please log in again.';

            case 403:

                return 'You do not have permission to access this task.';

            case 404:

                return 'The requested resource could not be found.';

        }

        if (
            typeof error.error?.message === 'string' &&
            error.error.message.trim()
        ) {

            return error.error.message;

        }

        if (
            error.error?.errors &&
            typeof error.error.errors === 'object'
        ) {

            const messages = Object.values(error.error.errors)
                .flat()
                .filter(
                    (message): message is string =>
                        typeof message === 'string'
                );

            if (messages.length > 0) {

                return messages.join(' ');

            }

        }

        return 'Something went wrong. Please try again.';

    }

}
