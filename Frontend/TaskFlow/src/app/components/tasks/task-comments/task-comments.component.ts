import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal
} from '@angular/core';

import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { finalize } from 'rxjs';

import { TaskCommentsService } from '../../../services/task-comments.service';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

import { TaskComment } from '../../../interfaces/task-comment.interface';

@Component({
  selector: 'app-task-comments',
  imports: [
    FormsModule,
    DatePipe
  ],
  templateUrl: './task-comments.component.html',
  styleUrl: './task-comments.component.scss'
})
export class TaskCommentsComponent {

  // =========================
  // SERVICES
  // =========================

  private _taskCommentsService = inject(TaskCommentsService);
  private _authService = inject(AuthService);
  private _toastService = inject(ToastService);
  private _destroyRef = inject(DestroyRef);

  // =========================
  // INPUTS
  // =========================

  taskId = input.required<number>();

  canManageComments = input<boolean>(false);

  // =========================
  // STATE
  // =========================

  comments = signal<TaskComment[]>([]);

  newComment = signal<string>('');

  editingCommentId = signal<number | null>(null);

  editedContent = signal<string>('');

  originalContent = signal<string>('');

  selectedDeleteComment = signal<TaskComment | null>(null);

  isLoading = signal<boolean>(false);

  isCreating = signal<boolean>(false);

  isUpdating = signal<boolean>(false);

  isDeleting = signal<boolean>(false);

  errorMessage = signal<string>('');

  createError = signal<string>('');

  editError = signal<string>('');

  deleteError = signal<string>('');

  readonly maxCommentLength = 2000;

  private loadVersion = 0;

  private operationVersion = 0;

  readonly currentUser = this._authService.getSession();

  // =========================
  // COMPUTED PROPERTIES
  // =========================

  totalComments = computed(() => {

    return this.comments().length;

  });

  newCommentLength = computed(() => {

    return this.newComment().length;

  });

  editedCommentLength = computed(() => {

    return this.editedContent().length;

  });

  isBusy = computed(() => {

    return this.isCreating() ||
           this.isUpdating() ||
           this.isDeleting();

  });

  canCreateComment = computed(() => {

    const content = this.newComment();

    return !!this.currentUser &&
           !this.isLoading() &&
           !this.errorMessage() &&
           !this.isBusy() &&
           this.editingCommentId() === null &&
           this.selectedDeleteComment() === null &&
           content.trim().length > 0 &&
           content.length <= this.maxCommentLength;

  });

  hasEditChanges = computed(() => {

    return this.editedContent().trim() !==
           this.originalContent().trim();

  });

  canSaveEdit = computed(() => {

    const content = this.editedContent();

    const comment = this.comments().find(
      c => c.id === this.editingCommentId()
    );

    return !!comment &&
           this.canEditComment(comment) &&
           !this.isLoading() &&
           !this.isBusy() &&
           this.hasEditChanges() &&
           content.trim().length > 0 &&
           content.length <= this.maxCommentLength;

  });

  // =========================
  // INITIALIZATION
  // =========================

  constructor() {

    effect(() => {

      const taskId = this.taskId();

      this.operationVersion++;

      this.resetState();

      this.getComments(taskId);

    });

  }

  // =========================
  // GET COMMENTS
  // =========================

  getComments(taskId: number = this.taskId()) {

    const version = ++this.loadVersion;

    this.isLoading.set(true);

    this.errorMessage.set('');

    this._taskCommentsService
      .getAll(taskId)
      .pipe(
        takeUntilDestroyed(this._destroyRef),
        finalize(() => {

          if (
            version === this.loadVersion &&
            taskId === this.taskId()
          ) {

            this.isLoading.set(false);

          }

        })
      )
      .subscribe({

        next: (response) => {

          if (
            version !== this.loadVersion ||
            taskId !== this.taskId()
          ) {

            return;

          }

          this.comments.set(response);

        },

        error: (error: HttpErrorResponse) => {

          if (
            version !== this.loadVersion ||
            taskId !== this.taskId()
          ) {

            return;

          }

          this.comments.set([]);

          this.errorMessage.set(
            this.getErrorMessage(error)
          );

        }

      });

  }

  // =========================
  // REFRESH
  // =========================

  refreshComments() {

    if (
      this.isLoading() ||
      this.isBusy() ||
      this.editingCommentId() !== null ||
      this.selectedDeleteComment() !== null
    ) {

      return;

    }

    this.getComments();

  }

  // =========================
  // NEW COMMENT CONTENT
  // =========================

  updateNewComment(content: string) {

    this.newComment.set(content);

    this.createError.set('');

  }

  // =========================
  // CREATE COMMENT
  // =========================

  createComment() {

    if (!this.canCreateComment()) {

      return;

    }

    const taskId = this.taskId();

    const version = this.operationVersion;

    const content = this.newComment().trim();

    this.isCreating.set(true);

    this.createError.set('');

    this._taskCommentsService
      .create(taskId, { content })
      .pipe(
        takeUntilDestroyed(this._destroyRef),
        finalize(() => {

          if (this.isCurrentOperation(taskId, version)) {

            this.isCreating.set(false);

          }

        })
      )
      .subscribe({

        next: () => {

          if (!this.isCurrentOperation(taskId, version)) {

            return;

          }

          this.newComment.set('');

          this._toastService.success(
            'Comment posted successfully.'
          );

          this.getComments();

        },

        error: (error: HttpErrorResponse) => {

          if (!this.isCurrentOperation(taskId, version)) {

            return;

          }

          this.createError.set(
            this.getErrorMessage(error)
          );

        }

      });

  }

  // =========================
  // COMMENT PERMISSIONS
  // =========================

  isOwnComment(comment: TaskComment): boolean {

    return !!this.currentUser &&
           comment.userId === this.currentUser.userId;

  }

  canEditComment(comment: TaskComment): boolean {

    return this.isOwnComment(comment);

  }

  canDeleteComment(comment: TaskComment): boolean {

    return !!this.currentUser &&
           (
             this.isOwnComment(comment) ||
             this.canManageComments()
           );

  }

  // =========================
  // START EDIT
  // =========================

  startEdit(comment: TaskComment) {

    if (
      !this.canEditComment(comment) ||
      this.isLoading() ||
      this.isBusy() ||
      this.editingCommentId() !== null ||
      this.selectedDeleteComment() !== null ||
      comment.workTaskId !== this.taskId()
    ) {

      return;

    }

    this.editingCommentId.set(comment.id);

    this.editedContent.set(comment.content);

    this.originalContent.set(comment.content);

    this.editError.set('');

  }

  // =========================
  // UPDATE EDITED CONTENT
  // =========================

  updateEditedContent(content: string) {

    this.editedContent.set(content);

    this.editError.set('');

  }

  // =========================
  // CANCEL EDIT
  // =========================

  cancelEdit() {

    if (this.isUpdating()) {

      return;

    }

    this.resetEditState();

  }

  // =========================
  // SAVE EDIT
  // =========================

  saveEdit() {

    const commentId = this.editingCommentId();

    if (
      commentId === null ||
      !this.canSaveEdit()
    ) {

      return;

    }

    const taskId = this.taskId();

    const version = this.operationVersion;

    const content = this.editedContent().trim();

    this.isUpdating.set(true);

    this.editError.set('');

    this._taskCommentsService
      .update(taskId, commentId, { content })
      .pipe(
        takeUntilDestroyed(this._destroyRef),
        finalize(() => {

          if (this.isCurrentOperation(taskId, version)) {

            this.isUpdating.set(false);

          }

        })
      )
      .subscribe({

        next: () => {

          if (!this.isCurrentOperation(taskId, version)) {

            return;

          }

          this.resetEditState();

          this._toastService.success(
            'Comment updated successfully.'
          );

          this.getComments();

        },

        error: (error: HttpErrorResponse) => {

          if (!this.isCurrentOperation(taskId, version)) {

            return;

          }

          this.editError.set(
            this.getErrorMessage(error)
          );

        }

      });

  }

  // =========================
  // OPEN DELETE CONFIRMATION
  // =========================

  openDeleteComment(comment: TaskComment) {

    if (
      !this.canDeleteComment(comment) ||
      this.isLoading() ||
      this.isBusy() ||
      this.editingCommentId() !== null ||
      this.selectedDeleteComment() !== null ||
      comment.workTaskId !== this.taskId()
    ) {

      return;

    }

    this.selectedDeleteComment.set(comment);

    this.deleteError.set('');

  }

  // =========================
  // CLOSE DELETE CONFIRMATION
  // =========================

  closeDeleteComment() {

    if (this.isDeleting()) {

      return;

    }

    this.selectedDeleteComment.set(null);

    this.deleteError.set('');

  }

  // =========================
  // DELETE COMMENT
  // =========================

  deleteComment() {

    const comment = this.selectedDeleteComment();

    if (
      !comment ||
      !this.canDeleteComment(comment) ||
      this.isLoading() ||
      this.isBusy() ||
      comment.workTaskId !== this.taskId()
    ) {

      return;

    }

    const taskId = this.taskId();

    const version = this.operationVersion;

    this.isDeleting.set(true);

    this.deleteError.set('');

    this._taskCommentsService
      .delete(taskId, comment.id)
      .pipe(
        takeUntilDestroyed(this._destroyRef),
        finalize(() => {

          if (this.isCurrentOperation(taskId, version)) {

            this.isDeleting.set(false);

          }

        })
      )
      .subscribe({

        next: () => {

          if (!this.isCurrentOperation(taskId, version)) {

            return;

          }

          this.selectedDeleteComment.set(null);

          this._toastService.success(
            'Comment deleted successfully.'
          );

          this.getComments();

        },

        error: (error: HttpErrorResponse) => {

          if (!this.isCurrentOperation(taskId, version)) {

            return;

          }

          this.deleteError.set(
            this.getErrorMessage(error)
          );

        }

      });

  }

  // =========================
  // RESET EDIT STATE
  // =========================

  private resetEditState() {

    this.editingCommentId.set(null);

    this.editedContent.set('');

    this.originalContent.set('');

    this.editError.set('');

  }

  // =========================
  // RESET COMPONENT STATE
  // =========================

  private resetState() {

    this.comments.set([]);

    this.newComment.set('');

    this.selectedDeleteComment.set(null);

    this.isLoading.set(false);

    this.isCreating.set(false);

    this.isUpdating.set(false);

    this.isDeleting.set(false);

    this.errorMessage.set('');

    this.createError.set('');

    this.deleteError.set('');

    this.resetEditState();

  }

  // =========================
  // STALE RESPONSE PROTECTION
  // =========================

  private isCurrentOperation(
    taskId: number,
    version: number
  ): boolean {

    return taskId === this.taskId() &&
           version === this.operationVersion;

  }

  // =========================
  // USER INITIALS
  // =========================

  getInitials(name: string): string {

    if (!name?.trim()) {

      return '?';

    }

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(word => word.charAt(0).toUpperCase())
      .join('');

  }

  // =========================
  // USER ROLE CLASS
  // =========================

  getRoleClass(role: string): string {

    switch (role?.toLowerCase()) {

      case 'admin':
        return 'admin';

      case 'manager':
        return 'manager';

      case 'employee':
        return 'employee';

      default:
        return 'unknown';

    }

  }

  // =========================
  // ERROR HANDLING
  // =========================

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

      return error.error?.message ||
             'You do not have permission to perform this action.';

    }

    if (error.status === 404) {

      return error.error?.message ||
             'The requested resource was not found.';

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

      const validationErrors = Object
        .values(error.error.errors)
        .flat()
        .filter(
          (message): message is string =>
            typeof message === 'string'
        );

      if (validationErrors.length > 0) {

        return validationErrors.join(' ');

      }

    }

    return 'Something went wrong. Please try again.';

  }

}