import { Component, inject, output, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { ProjectsService } from '../../../services/projects.service';

import {
    Project,
    CreateProject
} from '../../../interfaces/project.interface';

@Component({
    selector: 'app-create-project',
    imports: [FormsModule],
    templateUrl: './create-project.component.html',
    styleUrl: './create-project.component.scss'
})
export class CreateProjectComponent {

    private _projectsService = inject(ProjectsService);

    closed = output<void>();

    projectCreated = output<Project>();

    isSaving = signal(false);

    errorMessage = signal('');

    project: CreateProject = {
        name: '',
        description: '',
        startDate: '',
        dueDate: ''
    };

    close(): void {

        if (this.isSaving()) {
            return;
        }

        this.closed.emit();

    }

    createProject(form: NgForm): void {

        if (this.isSaving()) {
            return;
        }

        this.errorMessage.set('');

        if (form.invalid) {

            form.control.markAllAsTouched();

            return;

        }

        const name = this.project.name.trim();

        const description =
            this.project.description?.trim() || null;

        if (name.length < 3 || name.length > 150) {

            this.errorMessage.set(
                'Project name must be between 3 and 150 characters.'
            );

            return;

        }

        if (description && description.length > 1000) {

            this.errorMessage.set(
                'Description cannot exceed 1000 characters.'
            );

            return;

        }

        const startDate = new Date(this.project.startDate);

        const dueDate = new Date(this.project.dueDate);

        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(dueDate.getTime())
        ) {

            this.errorMessage.set(
                'Please enter valid project dates.'
            );

            return;

        }

        if (dueDate.getTime() <= startDate.getTime()) {

            this.errorMessage.set(
                'Due date must be after the start date.'
            );

            return;

        }

        const request: CreateProject = {

            name: name,

            description: description,

            startDate: startDate.toISOString(),

            dueDate: dueDate.toISOString()

        };

        this.isSaving.set(true);

        this._projectsService.create(request)
            .pipe(
                finalize(() => {
                    this.isSaving.set(false);
                })
            )
            .subscribe({

                next: response => {

                    this.projectCreated.emit(response);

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

        if (error.error?.errors) {

            const messages =
                Object.values(error.error.errors).flat();

            const message = messages.find(
                item => typeof item === 'string'
            );

            if (typeof message === 'string') {

                return message;

            }

        }

        if (error.status === 403) {

            return 'You do not have permission to create projects.';

        }

        return 'Unable to create project. Please try again.';

    }

}