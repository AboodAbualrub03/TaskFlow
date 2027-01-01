import {
    Component,
    inject,
    input,
    output,
    signal,
    computed
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { ProjectsService } from '../../../services/projects.service';
import { Project } from '../../../interfaces/project.interface';

@Component({
    selector: 'app-delete-project',
    imports: [FormsModule],
    templateUrl: './delete-project.component.html',
    styleUrl: './delete-project.component.scss'
})
export class DeleteProjectComponent {

    private _projectsService = inject(ProjectsService);

    project = input.required<Project>();

    closed = output<void>();

    projectDeleted = output<number>();

    confirmationName = signal('');

    isDeleting = signal(false);

    errorMessage = signal('');

    canDelete = computed(() =>

        this.confirmationName() === this.project().name
        && !this.isDeleting()

    );

    close(): void {

        if (this.isDeleting()) {
            return;
        }

        this.closed.emit();

    }

    getStatusLabel(status: string): string {

        return status === 'OnHold'
            ? 'On Hold'
            : status;

    }

    deleteProject(): void {

        if (!this.canDelete()) {
            return;
        }

        const projectId = this.project().id;

        this.errorMessage.set('');

        this.isDeleting.set(true);

        this._projectsService.delete(projectId)
            .pipe(
                finalize(() => {
                    this.isDeleting.set(false);
                })
            )
            .subscribe({

                next: () => {

                    this.projectDeleted.emit(projectId);

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    private getErrorMessage(error: HttpErrorResponse): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.status === 403) {

            return 'You do not have permission to delete this project.';

        }

        if (error.status === 404) {

            return 'This project no longer exists.';

        }

        if (error.status === 409) {

            return 'This project cannot be deleted because of a conflict.';

        }

        return 'Unable to delete project. Please try again.';

    }

}