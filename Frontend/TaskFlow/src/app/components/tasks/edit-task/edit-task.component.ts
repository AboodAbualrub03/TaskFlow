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

import { finalize } from 'rxjs';

import { TasksService } from '../../../services/tasks.service';

import {
    Task,
    UpdateTask
} from '../../../interfaces/task.interface';

import { TaskStatus } from '../../../enums/task-status.enum';
import { TaskPriority } from '../../../enums/task-priority.enum';

@Component({
    selector: 'app-edit-task',
    imports: [FormsModule],
    templateUrl: './edit-task.component.html',
    styleUrl: './edit-task.component.scss'
})
export class EditTaskComponent implements OnInit {

    private _tasksService = inject(TasksService);

    private _destroyRef = inject(DestroyRef);

    // ==============================
    // Inputs
    // ==============================

    task = input.required<Task>();

    // ==============================
    // Outputs
    // ==============================

    closed = output<void>();

    taskUpdated = output<void>();

    // ==============================
    // State
    // ==============================

    isSubmitting = signal(false);

    submitted = signal(false);

    errorMessage = signal('');

    // ==============================
    // Form Fields
    // ==============================

    title = signal('');

    description = signal('');

    priority = signal<TaskPriority>(TaskPriority.Medium);

    dueDate = signal('');

    // ==============================
    // Original Values
    // ==============================

    private originalTitle = '';

    private originalDescription = '';

    private originalPriority = TaskPriority.Medium;

    private originalDueDate = '';

    private originalDueDateValue: string | null = null;

    private originalStatus: TaskStatus | null = null;

    private originalAssignedToUserId: number | null = null;

    // ==============================
    // Priority Options
    // ==============================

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

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this.initializeForm();

    }

    // ==============================
    // Initialize Form
    // ==============================

    private initializeForm(): void {

        const task = this.task();

        const priority = this.getPriorityValue(
            task.priority
        );

        const status = this.getStatusValue(
            task.status
        );

        if (priority === null || status === null) {

            this.errorMessage.set(
                'The task contains an unsupported status or priority.'
            );

        }

        this.originalTitle = task.title;

        this.originalDescription = task.description ?? '';

        this.originalPriority =
            priority ?? TaskPriority.Medium;

        this.originalDueDate =
            this.toLocalDateTime(task.dueDate);

        this.originalDueDateValue = task.dueDate;

        this.originalStatus = status;

        this.originalAssignedToUserId =
            task.assignedToUserId;

        this.title.set(this.originalTitle);

        this.description.set(this.originalDescription);

        this.priority.set(this.originalPriority);

        this.dueDate.set(this.originalDueDate);

    }

    // ==============================
    // Title Validation
    // ==============================

    titleError = computed(() => {

        const title = this.title().trim();

        if (!title) {

            return 'Task title is required.';

        }

        if (title.length < 3) {

            return 'Task title must contain at least 3 characters.';

        }

        if (title.length > 200) {

            return 'Task title cannot exceed 200 characters.';

        }

        return '';

    });

    // ==============================
    // Description Validation
    // ==============================

    descriptionError = computed(() => {

        if (this.description().trim().length > 2000) {

            return 'Description cannot exceed 2000 characters.';

        }

        return '';

    });

    // ==============================
    // Priority Validation
    // ==============================

    priorityError = computed(() => {

        const isValid = this.priorities.some(
            option => option.value === this.priority()
        );

        if (!isValid) {

            return 'Please select a valid priority.';

        }

        return '';

    });

    // ==============================
    // Due Date Validation
    // ==============================

    dueDateError = computed(() => {

        const dueDate = this.dueDate();

        if (!dueDate) {

            return '';

        }

        const date = new Date(dueDate);

        if (Number.isNaN(date.getTime())) {

            return 'Please enter a valid due date.';

        }

        return '';

    });

    // ==============================
    // Form Validation
    // ==============================

    isFormValid = computed(() => {

        return (

            !this.titleError() &&

            !this.descriptionError() &&

            !this.priorityError() &&

            !this.dueDateError()

        );

    });

    // ==============================
    // Detect Changes
    // ==============================

    hasChanges = computed(() => {

        return (

            this.title().trim() !==
                this.originalTitle.trim() ||

            this.description().trim() !==
                this.originalDescription.trim() ||

            this.priority() !==
                this.originalPriority ||

            this.dueDate() !==
                this.originalDueDate

        );

    });

    // ==============================
    // Submit Permission
    // ==============================

    canSubmit = computed(() => {

        return (

            this.isFormValid() &&

            this.hasChanges() &&

            !this.isSubmitting() &&

            this.originalStatus !== null

        );

    });

    // ==============================
    // Update Task
    // ==============================

    updateTask(): void {

        this.submitted.set(true);

        this.errorMessage.set('');

        const status = this.originalStatus;

        if (status === null) {

            this.errorMessage.set(
                'Unable to update a task with an invalid status.'
            );

            return;

        }

        if (!this.canSubmit()) {

            return;

        }

        const description = this.description().trim();

        const dueDate = this.dueDate();

        const dueDateValue =

            dueDate === this.originalDueDate

                ? this.originalDueDateValue

                : dueDate

                    ? new Date(dueDate).toISOString()

                    : null;

        const request: UpdateTask = {

            title: this.title().trim(),

            description: description || null,

            priority: this.priority(),

            status: status,

            dueDate: dueDateValue,

            assignedToUserId:
                this.originalAssignedToUserId

        };

        this.isSubmitting.set(true);

        this._tasksService
            .update(this.task().id, request)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() => {

                    this.isSubmitting.set(false);

                })

            )
            .subscribe({

                next: () => {

                    this.taskUpdated.emit();

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Reset Form
    // ==============================

    resetForm(): void {

        if (this.isSubmitting()) {

            return;

        }

        this.title.set(this.originalTitle);

        this.description.set(this.originalDescription);

        this.priority.set(this.originalPriority);

        this.dueDate.set(this.originalDueDate);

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
    // Priority Mapping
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
    // Status Mapping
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
    // Date Formatting
    // ==============================

    private toLocalDateTime(
        value: string | null
    ): string {

        if (!value) {

            return '';

        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {

            return '';

        }

        const pad = (number: number): string =>

            String(number).padStart(2, '0');

        const year = date.getFullYear();

        const month = pad(date.getMonth() + 1);

        const day = pad(date.getDate());

        const hours = pad(date.getHours());

        const minutes = pad(date.getMinutes());

        return `${year}-${month}-${day}T${hours}:${minutes}`;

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

            return 'You do not have permission to update this task.';

        }

        if (error.status === 404) {

            return 'The requested task was not found.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.error?.errors) {

            const errors = Object
                .values(error.error.errors)
                .flat()
                .filter(
                    (value): value is string =>
                        typeof value === 'string'
                );

            if (errors.length > 0) {

                return errors.join(' ');

            }

        }

        return 'Unable to update the task. Please try again.';

    }

}