import {
    Component,
    input,
    output,
    signal,
    computed,
    inject,
    OnInit,
    DestroyRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
    finalize,
    switchMap,
    throwError
} from 'rxjs';

// ==============================
// Services
// ==============================

import { TasksService } from '../../../services/tasks.service';
import { ProjectMembersService } from '../../../services/project-members.service';
import { AuthService } from '../../../services/auth.service';

// ==============================
// Interfaces
// ==============================

import {
    Task,
    UpdateTaskStatus
} from '../../../interfaces/task.interface';

import {
    ProjectMember
} from '../../../interfaces/project-member.interface';

// ==============================
// Enums
// ==============================

import { TaskStatus } from '../../../enums/task-status.enum';

// ==============================
// Status Transition Interface
// ==============================

interface StatusTransition {

    value: TaskStatus;

    label: string;

    action: string;

    description: string;

    requiresManagement: boolean;

    requiresAssignment: boolean;

}

@Component({
    selector: 'app-update-task-status',
    imports: [
        FormsModule
    ],
    templateUrl: './update-task-status.component.html',
    styleUrl: './update-task-status.component.scss'
})
export class UpdateTaskStatusComponent implements OnInit {

    // ==============================
    // Dependency Injection
    // ==============================

    private _tasksService = inject(TasksService);

    private _projectMembersService = inject(ProjectMembersService);

    private _authService = inject(AuthService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Inputs
    // ==============================

    task = input.required<Task>();

    // ==============================
    // Outputs
    // ==============================

    closed = output<void>();

    statusUpdated = output<void>();

    // ==============================
    // State
    // ==============================

    members = signal<ProjectMember[]>([]);

    selectedStatus = signal<TaskStatus | null>(null);

    isMembersLoading = signal(false);

    isSubmitting = signal(false);

    errorMessage = signal('');

    membersError = signal('');

    // ==============================
    // Current User
    // ==============================

    currentUser = this._authService.getSession();

    // ==============================
    // Status Transitions
    // ==============================

    private readonly startTransition: StatusTransition = {

        value: TaskStatus.InProgress,

        label: 'In Progress',

        action: 'Start task',

        description: 'Start working on this task.',

        requiresManagement: false,

        requiresAssignment: true

    };

    private readonly reviewTransition: StatusTransition = {

        value: TaskStatus.InReview,

        label: 'In Review',

        action: 'Submit for review',

        description: 'Submit this task for management review.',

        requiresManagement: false,

        requiresAssignment: true

    };

    private readonly completeTransition: StatusTransition = {

        value: TaskStatus.Completed,

        label: 'Completed',

        action: 'Approve task',

        description: 'Approve the task and mark it as completed.',

        requiresManagement: true,

        requiresAssignment: false

    };

    private readonly returnTransition: StatusTransition = {

        value: TaskStatus.InProgress,

        label: 'In Progress',

        action: 'Return task',

        description: 'Return this task for additional work.',

        requiresManagement: true,

        requiresAssignment: true

    };

    private readonly reopenTransition: StatusTransition = {

        value: TaskStatus.InProgress,

        label: 'In Progress',

        action: 'Reopen task',

        description: 'Reopen this completed task for further work.',

        requiresManagement: true,

        requiresAssignment: true

    };

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this.getMembers();

    }

    // ==============================
    // Current Status
    // ==============================

    currentStatus = computed(() =>

        this.getStatusValue(this.task().status)

    );

    // ==============================
    // Management Permission
    // ==============================

    canManageTask = computed(() =>

        this.hasManagementPermission(this.members())

    );

    // ==============================
    // Assigned Member Permission
    // ==============================

    isAssignedMember = computed(() =>

        this.hasAssignedPermission(
            this.task(),
            this.members()
        )

    );

    // ==============================
    // Active Assigned User
    // ==============================

    hasActiveAssignment = computed(() =>

        this.hasValidAssignment(
            this.task(),
            this.members()
        )

    );

    // ==============================
    // Available Status Transitions
    // ==============================

    availableTransitions = computed(() => {

        if (
            this.isMembersLoading() ||
            this.membersError()
        ) {
            return [];
        }

        return this.getAllowedTransitions(
            this.task(),
            this.members()
        );

    });

    // ==============================
    // Selected Transition
    // ==============================

    selectedTransition = computed(() =>

        this.availableTransitions().find(

            transition =>
                transition.value === this.selectedStatus()

        ) ?? null

    );

    // ==============================
    // Action Label
    // ==============================

    actionLabel = computed(() =>

        this.selectedTransition()?.action
        ?? 'Update status'

    );

    // ==============================
    // Assignment Warning
    // ==============================

    assignmentWarning = computed(() => {

        if (
            this.isMembersLoading() ||
            this.membersError()
        ) {
            return '';
        }

        if (this.hasActiveAssignment()) {
            return '';
        }

        if (
            !this.canManageTask() &&
            !this.isAssignedMember()
        ) {
            return '';
        }

        const transitions = this.getWorkflowTransitions(
            this.task().status
        );

        const hasRestrictedTransition = transitions.some(

            transition =>

                transition.requiresAssignment &&

                (
                    !transition.requiresManagement ||
                    this.canManageTask()
                )

        );

        if (hasRestrictedTransition) {

            return 'An active project member must be assigned to this task before it can move to In Progress or In Review.';

        }

        return '';

    });

    // ==============================
    // Check Changes
    // ==============================

    hasChanges = computed(() =>

        this.selectedStatus() !== null &&

        this.selectedStatus() !== this.currentStatus()

    );

    // ==============================
    // Form Validation
    // ==============================

    canSubmit = computed(() =>

        this.currentStatus() !== null &&

        this.hasChanges() &&

        this.selectedTransition() !== null &&

        !this.isSubmitting() &&

        !this.isMembersLoading() &&

        !this.membersError()

    );

    // ==============================
    // Load Project Members
    // ==============================

    getMembers(): void {

        if (
            this.isMembersLoading() ||
            this.isSubmitting()
        ) {
            return;
        }

        this.isMembersLoading.set(true);

        this.membersError.set('');

        this.selectedStatus.set(null);

        this._projectMembersService
            .getAll(this.task().projectId)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isMembersLoading.set(false);

                })

            )
            .subscribe({

                next: response => {

                    this.members.set(response);

                },

                error: (error: HttpErrorResponse) => {

                    this.members.set([]);

                    this.membersError.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Select Status
    // ==============================

    selectStatus(status: TaskStatus): void {

        if (
            this.isSubmitting() ||
            this.isMembersLoading()
        ) {
            return;
        }

        const isAllowed = this.availableTransitions().some(

            transition => transition.value === status

        );

        if (!isAllowed) {
            return;
        }

        this.selectedStatus.set(status);

        this.errorMessage.set('');

    }

    // ==============================
    // Update Task Status
    // ==============================

    updateStatus(): void {

        this.errorMessage.set('');

        if (!this.canSubmit()) {
            return;
        }

        const selectedStatus = this.selectedStatus();

        if (selectedStatus === null) {
            return;
        }

        const originalTask = this.task();

        this.isSubmitting.set(true);

        // Retrieve the latest task before updating.

        this._tasksService
            .getById(originalTask.id)
            .pipe(

                switchMap(latestTask => {

                    // Check if the status has changed.

                    if (
                        latestTask.status !== originalTask.status
                    ) {

                        return throwError(() =>

                            new Error(
                                'The task status has changed. Close this window and reopen it.'
                            )

                        );

                    }

                    // Check if the assignment has changed.

                    if (
                        latestTask.assignedToUserId !==
                        originalTask.assignedToUserId
                    ) {

                        return throwError(() =>

                            new Error(
                                'The task assignment has changed. Close this window and reopen it.'
                            )

                        );

                    }

                    // Retrieve the latest project members.

                    return this._projectMembersService
                        .getAll(latestTask.projectId)
                        .pipe(

                            switchMap(latestMembers => {

                                this.members.set(latestMembers);

                                const allowedTransitions =
                                    this.getAllowedTransitions(
                                        latestTask,
                                        latestMembers
                                    );

                                const isAllowed =
                                    allowedTransitions.some(

                                        transition =>
                                            transition.value === selectedStatus

                                    );

                                if (!isAllowed) {

                                    return throwError(() =>

                                        new Error(
                                            'This status transition is no longer available.'
                                        )

                                    );

                                }

                                const request: UpdateTaskStatus = {

                                    status: selectedStatus

                                };

                                return this._tasksService.updateStatus(

                                    latestTask.id,

                                    request

                                );

                            })

                        );

                }),

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isSubmitting.set(false);

                })

            )
            .subscribe({

                next: () => {

                    this.statusUpdated.emit();

                },

                error: (error: unknown) => {

                    if (error instanceof HttpErrorResponse) {

                        this.errorMessage.set(
                            this.getErrorMessage(error)
                        );

                        return;

                    }

                    if (error instanceof Error) {

                        this.errorMessage.set(error.message);

                        return;

                    }

                    this.errorMessage.set(
                        'Unable to update the task status.'
                    );

                }

            });

    }

    // ==============================
    // Workflow Transitions
    // ==============================

    private getWorkflowTransitions(
        status: string
    ): StatusTransition[] {

        switch (status) {

            case 'Todo':

                return [
                    this.startTransition
                ];

            case 'InProgress':

                return [
                    this.reviewTransition
                ];

            case 'InReview':

                return [
                    this.completeTransition,
                    this.returnTransition
                ];

            case 'Completed':

                return [
                    this.reopenTransition
                ];

            default:

                return [];

        }

    }

    // ==============================
    // Allowed Transitions
    // ==============================

    private getAllowedTransitions(

        task: Task,

        members: ProjectMember[]

    ): StatusTransition[] {

        const canManage =
            this.hasManagementPermission(members);

        const isAssigned =
            this.hasAssignedPermission(task, members);

        const hasAssignment =
            this.hasValidAssignment(task, members);

        if (!canManage && !isAssigned) {
            return [];
        }

        return this.getWorkflowTransitions(task.status)
            .filter(transition => {

                if (
                    transition.requiresManagement &&
                    !canManage
                ) {
                    return false;
                }

                if (
                    transition.requiresAssignment &&
                    !hasAssignment
                ) {
                    return false;
                }

                return true;

            });

    }

    // ==============================
    // Management Permission Helper
    // ==============================

    private hasManagementPermission(
        members: ProjectMember[]
    ): boolean {

        const user = this.currentUser;

        if (!user) {
            return false;
        }

        if (user.role === 'Admin') {
            return true;
        }

        if (user.role !== 'Manager') {
            return false;
        }

        return members.some(

            member =>

                member.userId === user.userId &&

                member.isActive &&

                member.projectRole === 'ProjectManager'

        );

    }

    // ==============================
    // Assigned Permission Helper
    // ==============================

    private hasAssignedPermission(

        task: Task,

        members: ProjectMember[]

    ): boolean {

        const user = this.currentUser;

        if (!user) {
            return false;
        }

        if (task.assignedToUserId !== user.userId) {
            return false;
        }

        return members.some(

            member =>

                member.userId === user.userId &&

                member.isActive

        );

    }

    // ==============================
    // Assignment Validation Helper
    // ==============================

    private hasValidAssignment(

        task: Task,

        members: ProjectMember[]

    ): boolean {

        if (task.assignedToUserId === null) {
            return false;
        }

        return members.some(

            member =>

                member.userId === task.assignedToUserId &&

                member.isActive

        );

    }

    // ==============================
    // Reset Selection
    // ==============================

    resetSelection(): void {

        if (this.isSubmitting()) {
            return;
        }

        this.selectedStatus.set(null);

        this.errorMessage.set('');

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
    // Convert Status Value
    // ==============================

    private getStatusValue(
        status: string
    ): TaskStatus | null {

        switch (status) {

            case 'Todo':
                return TaskStatus.Todo;

            case 'InProgress':
                return TaskStatus.InProgress;

            case 'InReview':
                return TaskStatus.InReview;

            case 'Completed':
                return TaskStatus.Completed;

            default:
                return null;

        }

    }

    // ==============================
    // Error Handling
    // ==============================

    private getErrorMessage(
        error: HttpErrorResponse
    ): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (error.status === 401) {

            return 'Your session has expired.';

        }

        if (error.status === 403) {

            return 'You do not have permission to update this task status.';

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

        return 'Unable to complete the request. Please try again.';

    }

}