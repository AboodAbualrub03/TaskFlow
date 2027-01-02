import {
    Component,
    inject,
    signal,
    computed,
    input,
    output,
    OnInit,
    DestroyRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
    Subject,
    switchMap,
    catchError,
    finalize,
    EMPTY,
    of,
    expand,
    reduce
} from 'rxjs';

import { TasksService } from '../../../services/tasks.service';
import { ProjectsService } from '../../../services/projects.service';
import { ProjectMembersService } from '../../../services/project-members.service';

import {
    Task,
    CreateTask
} from '../../../interfaces/task.interface';

import { Project } from '../../../interfaces/project.interface';
import { ProjectMember } from '../../../interfaces/project-member.interface';

import { TaskPriority } from '../../../enums/task-priority.enum';

@Component({
    selector: 'app-create-task',
    imports: [
        FormsModule
    ],
    templateUrl: './create-task.component.html',
    styleUrl: './create-task.component.scss'
})
export class CreateTaskComponent implements OnInit {

    private _tasksService = inject(TasksService);

    private _projectsService = inject(ProjectsService);

    private _projectMembersService = inject(ProjectMembersService);

    private _destroyRef = inject(DestroyRef);

    private projectRequests = new Subject<number | null>();

    // ==============================
    // Inputs & Outputs
    // ==============================

    projectId = input<number | null>(null);

    closed = output<void>();

    taskCreated = output<Task>();

    // ==============================
    // State
    // ==============================

    projects = signal<Project[]>([]);

    members = signal<ProjectMember[]>([]);

    isProjectsLoading = signal(false);

    isMembersLoading = signal(false);

    isSubmitting = signal(false);

    submitted = signal(false);

    errorMessage = signal('');

    projectsError = signal('');

    membersError = signal('');

    // ==============================
    // Form
    // ==============================

    title = signal('');

    description = signal('');

    selectedProjectId = signal<number | null>(null);

    assignedToUserId = signal<number | null>(null);

    priority = signal<TaskPriority>(TaskPriority.Medium);

    dueDate = signal('');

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
    // Computed Values
    // ==============================

    activeMembers = computed(() =>

        this.members().filter(member => member.isActive)

    );

    selectedProject = computed(() =>

        this.projects().find(
            project => project.id === this.selectedProjectId()
        ) ?? null

    );

    isProjectLocked = computed(() =>

        this.projectId() !== null

    );

    // ==============================
    // Validation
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

    descriptionError = computed(() => {

        if (this.description().trim().length > 2000) {

            return 'Description cannot exceed 2000 characters.';

        }

        return '';

    });

    projectError = computed(() => {

        if (!this.selectedProjectId()) {

            return 'Please select a project.';

        }

        if (!this.selectedProject()) {

            return 'The selected project is unavailable.';

        }

        return '';

    });

    assignmentError = computed(() => {

        const userId = this.assignedToUserId();

        if (userId === null) {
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

    priorityError = computed(() => {

        const isValidPriority = this.priorities.some(

            item => item.value === this.priority()

        );

        return isValidPriority
            ? ''
            : 'Please select a valid priority.';

    });

    dueDateError = computed(() => {

        const dueDate = this.dueDate();

        if (!dueDate) {
            return '';
        }

        const selectedDate = new Date(dueDate);

        if (Number.isNaN(selectedDate.getTime())) {

            return 'Please enter a valid due date.';

        }

        return '';

    });

    isFormValid = computed(() =>

        !this.titleError() &&

        !this.descriptionError() &&

        !this.projectError() &&

        !this.assignmentError() &&

        !this.priorityError() &&

        !this.dueDateError()

    );

    canSubmit = computed(() =>

        this.isFormValid() &&

        !this.isProjectsLoading() &&

        !this.isMembersLoading() &&

        !this.isSubmitting() &&

        !this.projectsError() &&

        !this.membersError()

    );

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this.initializeMembersLoader();

        this.getProjects();

    }

    // ==============================
    // Load Projects
    // ==============================

    getProjects(): void {

        if (
            this.isProjectsLoading() ||
            this.isSubmitting()
        ) {
            return;
        }

        this.isProjectsLoading.set(true);

        this.projectsError.set('');

        this.projects.set([]);

        const fixedProjectId = this.projectId();

        const request = fixedProjectId !== null

            ? this._projectsService
                .getById(fixedProjectId)
                .pipe(
                    switchMap(project => of([project]))
                )

            : this._projectsService
                .getByCriteria({

                    pageNumber: 1,

                    pageSize: 100,

                    sortBy: 'Name',

                    sortDescending: false

                })
                .pipe(

                    expand(page => {

                        if (!page.hasNextPage) {
                            return EMPTY;
                        }

                        return this._projectsService
                            .getByCriteria({

                                pageNumber: page.pageNumber + 1,

                                pageSize: 100,

                                sortBy: 'Name',

                                sortDescending: false

                            });

                    }),

                    reduce(
                        (projects, page) => [

                            ...projects,

                            ...page.items

                        ],

                        [] as Project[]
                    )

                );

        request
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() =>
                    this.isProjectsLoading.set(false)
                )

            )
            .subscribe({

                next: projects => {

                    this.projects.set(projects);

                    const currentProjectId =
                        fixedProjectId ?? this.selectedProjectId();

                    const projectExists = projects.some(

                        project => project.id === currentProjectId

                    );

                    this.onProjectChange(

                        projectExists
                            ? currentProjectId
                            : null

                    );

                },

                error: (error: HttpErrorResponse) => {

                    this.selectedProjectId.set(null);

                    this.assignedToUserId.set(null);

                    this.projectRequests.next(null);

                    this.projectsError.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // ==============================
    // Project Selection
    // ==============================

    onProjectChange(projectId: number | null): void {

        if (this.isSubmitting()) {
            return;
        }

        if (
            this.isProjectLocked() &&
            projectId !== this.projectId()
        ) {
            return;
        }

        this.selectedProjectId.set(projectId);

        this.assignedToUserId.set(null);

        this.errorMessage.set('');

        this.projectRequests.next(projectId);

    }

    // ==============================
    // Members Loader
    // ==============================

    private initializeMembersLoader(): void {

        this.projectRequests
            .pipe(

                switchMap(projectId => {

                    this.members.set([]);

                    this.membersError.set('');

                    if (projectId === null) {

                        this.isMembersLoading.set(false);

                        return of([] as ProjectMember[]);

                    }

                    this.isMembersLoading.set(true);

                    return this._projectMembersService
                        .getAll(projectId)
                        .pipe(

                            catchError(
                                (error: HttpErrorResponse) => {

                                    this.membersError.set(
                                        this.getErrorMessage(error)
                                    );

                                    return of(
                                        [] as ProjectMember[]
                                    );

                                }
                            ),

                            finalize(() =>

                                this.isMembersLoading.set(false)

                            )

                        );

                }),

                takeUntilDestroyed(this._destroyRef)

            )
            .subscribe(members => {

                this.members.set(members);

            });

    }

    // ==============================
    // Reload Members
    // ==============================

    reloadMembers(): void {

        const projectId = this.selectedProjectId();

        if (
            projectId === null ||
            this.isMembersLoading() ||
            this.isSubmitting()
        ) {
            return;
        }

        this.assignedToUserId.set(null);

        this.projectRequests.next(projectId);

    }

    // ==============================
    // Create Task
    // ==============================

    createTask(): void {

        this.submitted.set(true);

        this.errorMessage.set('');

        if (!this.canSubmit()) {
            return;
        }

        const projectId = this.selectedProjectId();

        if (projectId === null) {
            return;
        }

        const request: CreateTask = {

            title: this.title().trim(),

            description:
                this.description().trim() || null,

            projectId: projectId,

            assignedToUserId:
                this.assignedToUserId(),

            priority: this.priority(),

            dueDate: this.dueDate()
                ? new Date(this.dueDate()).toISOString()
                : null

        };

        this.isSubmitting.set(true);

        this._tasksService
            .create(request)
            .pipe(

                takeUntilDestroyed(this._destroyRef),

                finalize(() =>
                    this.isSubmitting.set(false)
                )

            )
            .subscribe({

                next: task => {

                    this.taskCreated.emit(task);

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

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
    // Member Helpers
    // ==============================

    getFullName(member: ProjectMember): string {

        return `${member.firstName} ${member.lastName}`;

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

            return 'You do not have permission to perform this action.';

        }

        if (error.status === 404) {

            return 'The requested resource was not found.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        const validationErrors = error.error?.errors;

        if (
            validationErrors &&
            typeof validationErrors === 'object'
        ) {

            const messages = Object
                .values(validationErrors)
                .flat()
                .filter(
                    message => typeof message === 'string'
                );

            if (messages.length > 0) {

                return messages.join(' ');

            }

        }

        return 'Something went wrong. Please try again.';

    }

}