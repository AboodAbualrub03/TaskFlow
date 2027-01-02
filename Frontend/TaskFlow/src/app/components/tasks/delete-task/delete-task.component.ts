import {
  Component,
  input,
  output,
  signal,
  inject,
  DestroyRef
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { TasksService } from '../../../services/tasks.service';
import { Task } from '../../../interfaces/task.interface';

@Component({
  selector: 'app-delete-task',
  imports: [],
  templateUrl: './delete-task.component.html',
  styleUrl: './delete-task.component.scss'
})
export class DeleteTaskComponent {

  private _tasksService = inject(TasksService);
  private _destroyRef = inject(DestroyRef);

  // Inputs
  task = input.required<Task>();

  // Outputs
  closed = output<void>();
  taskDeleted = output<void>();

  // State
  isDeleting = signal(false);
  errorMessage = signal('');

  // Delete task
  deleteTask(): void {

    if (this.isDeleting()) {
      return;
    }

    this.errorMessage.set('');
    this.isDeleting.set(true);

    this._tasksService.delete(this.task().id)
      .pipe(
        takeUntilDestroyed(this._destroyRef),
        finalize(() => this.isDeleting.set(false))
      )
      .subscribe({
        next: () => {
          this.taskDeleted.emit();
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.getErrorMessage(error)
          );
        }
      });
  }

  // Close modal
  close(): void {

    if (this.isDeleting()) {
      return;
    }

    this.closed.emit();
  }

  // Status label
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

  // Status class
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

  // Priority class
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

  // Error handling
  private getErrorMessage(
    error: HttpErrorResponse
  ): string {

    if (error.status === 0) {
      return 'Unable to connect to the server. Please try again.';
    }

    if (error.status === 401) {
      return 'Your session has expired. Please log in again.';
    }

    if (error.status === 403) {
      return 'You do not have permission to delete this task.';
    }

    if (error.status === 404) {
      return 'This task no longer exists or is unavailable.';
    }

    if (typeof error.error?.message === 'string') {
      return error.error.message;
    }

    if (error.error?.errors) {

      const messages = Object.values(
        error.error.errors
      ).flat();

      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    return 'An error occurred while deleting the task. Please try again.';
  }
}