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

// ==============================
// Interfaces
// ==============================

import {
    Task,
    UpdateTask
} from '../../../interfaces/task.interface';

import {
    ProjectMember
} from '../../../interfaces/project-member.interface';

// ==============================
// Enums
// ==============================

import { TaskStatus } from '../../../enums/task-status.enum';
import { TaskPriority } from '../../../enums/task-priority.enum';

@Component({
    selector: 'app-assign-task',
    imports: [
        FormsModule
    ],
    templateUrl: './assign-task.component.html',
    styleUrl: './assign-task.component.scss'
})
export class AssignTaskComponent implements OnInit {

    // ==============================
    // Dependency Injection
    // ==============================

    private _tasksService = inject(TasksService);

    private _projectMembersService = inject(ProjectMembersService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Inputs
    // ==============================

    task = input.required<Task>();

    // ==============================
    // Outputs
    // ==============================

    closed = output<void>();

    taskAssigned = output<void>();

    // ==============================
    // State
    // ==============================

    members = signal<ProjectMember[]>([]);

    selectedUserId = signal<number | null>(null);

    isMembersLoading = signal(false);

    isSubmitting = signal(false);

    submitted = signal(false);

    errorMessage = signal('');

    membersError = signal('');

    // ==============================
    // Original Assignment
    // ==============================

    originalAssignedUserId = signal<number | null>(null);

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this.originalAssignedUserId.set(
            this.task().assignedToUserId
        );

        this.selectedUserId.set(
            this.task().assignedToUserId
        );

        this.getMembers();

    }

    // ==============================
    // Active Project Members
    // ==============================

    activeMembers = computed(() =>

        this.members().filter(
            member => member.isActive
        )

    );

    // ==============================
    // Selected Member
    // ==============================

    selectedMember = computed(() =>

        this.activeMembers().find(

            member =>
                member.userId === this.selectedUserId()

        ) ?? null

    );

    // ==============================
    // Current Assigned User
    // ==============================

    currentAssignedUser = computed(() =>

        this.members().find(

            member =>
                member.userId === this.originalAssignedUserId()

        ) ?? null

    );

    // ==============================
    // Assignment Permissions
    // ==============================

    canChangeAssignment = computed(() =>

        this.task().status === 'Todo' ||

        this.task().status === 'InProgress'

    );

    canUnassign = computed(() =>

        this.task().status === 'Todo'

    );

    // ==============================
    // Modal Title
    // ==============================

    modalTitle = computed(() =>

        this.originalAssignedUserId() === null

            ? 'Assign task'

            : 'Reassign task'

    );


  // ==============================
// Assignment Action Label
// ==============================

actionLabel = computed(() => {

    if (this.originalAssignedUserId() === null) {

        return 'Assign task';

    }

    if (this.selectedUserId() === null) {

        return 'Unassign task';

    }

    return 'Reassign task';

});

    // ==============================
    // Check Changes
    // ==============================

    hasChanges = computed(() =>

        this.selectedUserId() !==
        this.originalAssignedUserId()

    );

    // ==============================
    // Assignment Validation
    // ==============================

    assignmentError = computed(() => {

        if (!this.canChangeAssignment()) {

            return 'This task assignment cannot be changed.';

        }

        const userId = this.selectedUserId();

        if (userId === null) {

            if (!this.canUnassign()) {

                return 'An in-progress task must remain assigned.';

            }

            return '';

        }

        const isValidMember = this.activeMembers().some(

            member => member.userId === userId

        );

        if (!isValidMember) {

            return 'Please select an active project member.';

        }

        return '';

    });

    // ==============================
    // Form Validation
    // ==============================

    isFormValid = computed(() =>

        !this.assignmentError()

    );

    canSubmit = computed(() =>

        this.isFormValid() &&

        this.hasChanges() &&

        !this.isSubmitting() &&

        !this.isMembersLoading() &&

        !this.membersError()

    );

    // ==============================
    // Get Project Members
    // ==============================

    getMembers(): void {

        if (
            this.isSubmitting() ||
            this.isMembersLoading()
        ) {
            return;
        }

        this.isMembersLoading.set(true);

        this.membersError.set('');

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
    // Select User
    // ==============================

    selectUser(userId: number | null): void {

        if (
            this.isSubmitting() ||
            this.isMembersLoading() ||
            !this.canChangeAssignment()
        ) {
            return;
        }

        if (
            userId === null &&
            !this.canUnassign()
        ) {
            return;
        }

        this.selectedUserId.set(userId);

        this.errorMessage.set('');

    }

    // ==============================
    // Assign / Reassign / Unassign
    // ==============================

    assignTask(): void {

        this.submitted.set(true);

        this.errorMessage.set('');

        if (!this.canSubmit()) {
            return;
        }

        const selectedUserId = this.selectedUserId();

        const originalTask = this.task();

        this.isSubmitting.set(true);

        // Retrieve the latest task information
        // before updating its assignment.

        this._tasksService
            .getById(originalTask.id)
            .pipe(

                switchMap(latestTask => {

                    // ==============================
                    // Check Concurrent Changes
                    // ==============================

                    if (

                        latestTask.assignedToUserId !==
                        this.originalAssignedUserId()

                    ) {

                        return throwError(() =>

                            new Error(
                                'The task assignment has changed. Close this window and reopen it.'
                            )

                        );

                    }

                    // ==============================
                    // Validate Latest Status
                    // ==============================

                    if (

                        latestTask.status !== 'Todo' &&

                        latestTask.status !== 'InProgress'

                    ) {

                        return throwError(() =>

                            new Error(
                                'This task can no longer be assigned.'
                            )

                        );

                    }

                    if (

                        latestTask.status === 'InProgress' &&

                        selectedUserId === null

                    ) {

                        return throwError(() =>

                            new Error(
                                'An in-progress task must remain assigned.'
                            )

                        );

                    }

                    // ==============================
                    // Convert Enum Values
                    // ==============================

                    const status = this.getStatusValue(
                        latestTask.status
                    );

                    const priority = this.getPriorityValue(
                        latestTask.priority
                    );

                    if (
                        status === null ||
                        priority === null
                    ) {

                        return throwError(() =>

                            new Error(
                                'The task contains an invalid status or priority.'
                            )

                        );

                    }

                    // ==============================
                    // Update Request
                    // ==============================

                    const request: UpdateTask = {

                        title: latestTask.title,

                        description: latestTask.description,

                        status: status,

                        priority: priority,

                        dueDate: latestTask.dueDate,

                        assignedToUserId: selectedUserId

                    };

                    return this._tasksService.update(

                        latestTask.id,

                        request

                    );

                }),

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isSubmitting.set(false);

                })

            )
            .subscribe({

                next: () => {

                    this.taskAssigned.emit();

                },

                error: (error: unknown) => {

                    if (error instanceof HttpErrorResponse) {

                        this.errorMessage.set(
                            this.getErrorMessage(error)
                        );

                        return;

                    }

                    if (error instanceof Error) {

                        this.errorMessage.set(
                            error.message
                        );

                        return;

                    }

                    this.errorMessage.set(
                        'Unable to update the task assignment.'
                    );

                }

            });

    }

    // ==============================
    // Reset Selection
    // ==============================

    resetSelection(): void {

        if (this.isSubmitting()) {
            return;
        }

        this.selectedUserId.set(
            this.originalAssignedUserId()
        );

        this.submitted.set(false);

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
    // User Full Name
    // ==============================

    getFullName(member: ProjectMember): string {

        return `${member.firstName} ${member.lastName}`.trim();

    }

    // ==============================
    // User Initials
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
    // Convert Task Status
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
    // Convert Task Priority
    // ==============================

    private getPriorityValue(
        priority: string
    ): TaskPriority | null {

        switch (priority) {

            case 'Low':
                return TaskPriority.Low;

            case 'Medium':
                return TaskPriority.Medium;

            case 'High':
                return TaskPriority.High;

            case 'Urgent':
                return TaskPriority.Urgent;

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

            return 'You do not have permission to change this task assignment.';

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