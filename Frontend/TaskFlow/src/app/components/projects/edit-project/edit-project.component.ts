import {
    Component,
    inject,
    input,
    output,
    signal,
    OnInit
} from '@angular/core';

import { FormsModule, NgForm } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { ProjectsService } from '../../../services/projects.service';

import {
    Project,
    UpdateProject
} from '../../../interfaces/project.interface';

import { ProjectStatus } from '../../../enums/project-status.enum';

@Component({
    selector: 'app-edit-project',
    imports: [FormsModule],
    templateUrl: './edit-project.component.html',
    styleUrl: './edit-project.component.scss'
})
export class EditProjectComponent implements OnInit {

    private _projectsService = inject(ProjectsService);

    project = input.required<Project>();

    closed = output<void>();

    projectUpdated = output<Project>();

    isSaving = signal(false);

    errorMessage = signal('');

    statuses = [
        { value: ProjectStatus.Planned, label: 'Planned' },
        { value: ProjectStatus.Active, label: 'Active' },
        { value: ProjectStatus.OnHold, label: 'On Hold' },
        { value: ProjectStatus.Completed, label: 'Completed' },
        { value: ProjectStatus.Cancelled, label: 'Cancelled' }
    ];

    editObj: UpdateProject = {
        name: '',
        description: '',
        startDate: '',
        dueDate: '',
        status: ProjectStatus.Planned
    };

    ngOnInit(): void {

        const project = this.project();

        const status = this.getStatusValue(project.status);

        this.editObj = {
            name: project.name,
            description: project.description ?? '',
            startDate: this.toLocalDateTime(project.startDate),
            dueDate: this.toLocalDateTime(project.dueDate),
            status: status ?? ProjectStatus.Planned
        };

        if (status === undefined) {

            this.errorMessage.set(
                'Unable to recognize the current project status.'
            );

        }

    }

    private getStatusValue(
        status: string
    ): ProjectStatus | undefined {

        switch (status) {

            case 'Planned':
                return ProjectStatus.Planned;

            case 'Active':
                return ProjectStatus.Active;

            case 'OnHold':
                return ProjectStatus.OnHold;

            case 'Completed':
                return ProjectStatus.Completed;

            case 'Cancelled':
                return ProjectStatus.Cancelled;

            default:
                return undefined;

        }

    }

    private toLocalDateTime(value: string): string {

        const normalizedValue =
            /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
                ? value
                : `${value}Z`;

        const date = new Date(normalizedValue);

        if (Number.isNaN(date.getTime())) {
            return '';
        }

        const pad = (number: number) =>
            String(number).padStart(2, '0');

        return `${date.getFullYear()}-` +
            `${pad(date.getMonth() + 1)}-` +
            `${pad(date.getDate())}T` +
            `${pad(date.getHours())}:` +
            `${pad(date.getMinutes())}:` +
            `${pad(date.getSeconds())}`;

    }

    close(): void {

        if (this.isSaving()) {
            return;
        }

        this.closed.emit();

    }

    updateProject(form: NgForm): void {

        if (this.isSaving()) {
            return;
        }

        this.errorMessage.set('');

        if (this.getStatusValue(this.project().status) === undefined) {

            this.errorMessage.set(
                'Unable to recognize the current project status.'
            );

            return;

        }

        if (form.invalid) {

            form.control.markAllAsTouched();

            return;

        }

        const name = this.editObj.name.trim();

        const description =
            this.editObj.description?.trim() || null;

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

        if (!this.statuses.some(
            status => status.value === this.editObj.status
        )) {

            this.errorMessage.set(
                'Please select a valid project status.'
            );

            return;

        }

        const startDate = new Date(this.editObj.startDate);

        const dueDate = new Date(this.editObj.dueDate);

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

        const request: UpdateProject = {

            name: name,

            description: description,

            startDate: startDate.toISOString(),

            dueDate: dueDate.toISOString(),

            status: this.editObj.status

        };

        this.isSaving.set(true);

        this._projectsService.update(
            this.project().id,
            request
        )
        .pipe(
            finalize(() => {
                this.isSaving.set(false);
            })
        )
        .subscribe({

            next: response => {

                this.projectUpdated.emit(response);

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

            return 'You do not have permission to update this project.';

        }

        if (error.status === 404) {

            return 'This project no longer exists.';

        }

        return 'Unable to update project. Please try again.';

    }

}