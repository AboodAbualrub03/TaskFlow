import {
    Component,
    inject,
    signal,
    computed,
    OnInit,
    DestroyRef
} from '@angular/core';

import { DatePipe } from '@angular/common';

import {
    ActivatedRoute,
    RouterLink
} from '@angular/router';

import { HttpErrorResponse } from '@angular/common/http';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
    catchError,
    finalize,
    switchMap,
    forkJoin,
    tap,
    EMPTY,
    Subject,
    of
} from 'rxjs';

import { ProjectsService } from '../../../services/projects.service';

import { ProjectMembersService } from '../../../services/project-members.service';

import { TasksService } from '../../../services/tasks.service';

import { Project } from '../../../interfaces/project.interface';

import { TaskStatus } from '../../../enums/task-status.enum';

import { ProjectMembersComponent } from '../project-members/project-members.component';

@Component({
    selector: 'app-project-details',
    imports: [
        DatePipe,
        RouterLink,
        ProjectMembersComponent
    ],
    templateUrl: './project-details.component.html',
    styleUrl: './project-details.component.scss'
})
export class ProjectDetailsComponent implements OnInit {

    private _projectsService = inject(ProjectsService);

    private _projectMembersService = inject(ProjectMembersService);

    private _tasksService = inject(TasksService);

    private _route = inject(ActivatedRoute);

    private _destroyRef = inject(DestroyRef);

    private statisticsRequests = new Subject<number>();

    private projectRequests = new Subject<number>();

    // ==============================
    // Project State
    // ==============================

    projectId = signal<number | null>(null);

    project = signal<Project | null>(null);

    isLoading = signal(false);

    errorMessage = signal('');

    activeTab = signal<
        'overview' | 'members' | 'tasks'
    >('overview');

    // ==============================
    // Statistics State
    // ==============================

    isStatisticsLoading = signal(false);

    statisticsError = signal('');

    totalMembers = signal<number | null>(null);

    totalTasks = signal<number | null>(null);

    completedTasks = signal<number | null>(null);

    overdueTasks = signal<number | null>(null);

    // ==============================
    // Project Progress
    // ==============================

    completionRate = computed(() => {

        const total = this.totalTasks();

        const completed = this.completedTasks();

        if (total === null || completed === null) {
            return null;
        }

        if (total === 0) {
            return 0;
        }

        return Math.min(
            100,
            Math.round((completed / total) * 100)
        );

    });

    // ==============================
    // Lifecycle
    // ==============================

    ngOnInit(): void {

        this.initializeStatisticsLoader();

        this.initializeProjectLoader();

        this._route.paramMap
            .pipe(
                takeUntilDestroyed(this._destroyRef)
            )
            .subscribe(params => {

                const id = Number(params.get('id'));

                this.project.set(null);

                this.projectId.set(null);

                this.errorMessage.set('');

                this.activeTab.set('overview');

                this.resetStatistics();

                if (
                    !Number.isSafeInteger(id) ||
                    id <= 0
                ) {

                    this.projectRequests.next(0);

                    this.statisticsRequests.next(0);

                    this.errorMessage.set(
                        'Invalid project ID.'
                    );

                    return;

                }

                this.projectId.set(id);

                this.statisticsRequests.next(0);

                this.projectRequests.next(id);

            });

    }

    // ==============================
    // Project Loader
    // ==============================

    private initializeProjectLoader(): void {

        this.projectRequests
            .pipe(

                switchMap(id => {

                    if (id <= 0) {
                        return EMPTY;
                    }

                    this.isLoading.set(true);

                    this.errorMessage.set('');

                    return this._projectsService
                        .getById(id)
                        .pipe(

                            tap(project => {

                                this.project.set(project);

                                this.getStatistics();

                            }),

                            catchError(
                                (error: HttpErrorResponse) => {

                                    this.errorMessage.set(
                                        this.getErrorMessage(error)
                                    );

                                    return EMPTY;

                                }
                            ),

                            finalize(() =>
                                this.isLoading.set(false)
                            )

                        );

                }),

                takeUntilDestroyed(this._destroyRef)

            )
            .subscribe();

    }

    // ==============================
    // Get Project / Retry
    // ==============================

    getProject(): void {

        const id = this.projectId();

        if (id === null || this.isLoading()) {
            return;
        }

        this.projectRequests.next(id);

    }

    // ==============================
    // Statistics Loader
    // ==============================

    private initializeStatisticsLoader(): void {

        this.statisticsRequests
            .pipe(

                switchMap(projectId => {

                    if (projectId <= 0) {
                        return EMPTY;
                    }

                    this.isStatisticsLoading.set(true);

                    this.statisticsError.set('');

                    return forkJoin({

                        members:
                            this._projectMembersService
                                .getAll(projectId)
                                .pipe(
                                    catchError(() => of(null))
                                ),

                        totalTasks:
                            this._tasksService
                                .getByCriteria({
                                    projectId,
                                    pageNumber: 1,
                                    pageSize: 1
                                })
                                .pipe(
                                    catchError(() => of(null))
                                ),

                        completedTasks:
                            this._tasksService
                                .getByCriteria({
                                    projectId,
                                    status: TaskStatus.Completed,
                                    pageNumber: 1,
                                    pageSize: 1
                                })
                                .pipe(
                                    catchError(() => of(null))
                                ),

                        overdueTasks:
                            this._tasksService
                                .getByCriteria({
                                    projectId,
                                    isOverdue: true,
                                    pageNumber: 1,
                                    pageSize: 1
                                })
                                .pipe(
                                    catchError(() => of(null))
                                )

                    }).pipe(

                        tap(response => {

                            this.totalMembers.set(
                                response.members?.length ?? null
                            );

                            this.totalTasks.set(
                                response.totalTasks?.totalCount ?? null
                            );

                            this.completedTasks.set(
                                response.completedTasks?.totalCount ?? null
                            );

                            this.overdueTasks.set(
                                response.overdueTasks?.totalCount ?? null
                            );

                            if (
                                response.members === null ||
                                response.totalTasks === null ||
                                response.completedTasks === null ||
                                response.overdueTasks === null
                            ) {

                                this.statisticsError.set(
                                    'Some project statistics could not be loaded.'
                                );

                            }

                        }),

                        catchError(() => {

                            this.statisticsError.set(
                                'Unable to load project statistics.'
                            );

                            return EMPTY;

                        }),

                        finalize(() =>
                            this.isStatisticsLoading.set(false)
                        )

                    );

                }),

                takeUntilDestroyed(this._destroyRef)

            )
            .subscribe();

    }

    // ==============================
    // Get Statistics
    // ==============================

    getStatistics(): void {

        const id = this.projectId();

        if (id === null || !this.project()) {
            return;
        }

        this.statisticsRequests.next(id);

    }

    // ==============================
    // Reset Statistics
    // ==============================

    private resetStatistics(): void {

        this.totalMembers.set(null);

        this.totalTasks.set(null);

        this.completedTasks.set(null);

        this.overdueTasks.set(null);

        this.statisticsError.set('');

    }

    // ==============================
    // Members Count Synchronization
    // ==============================

    onMembersCountChanged(count: number): void {

        this.totalMembers.set(count);

    }

    // ==============================
    // Tabs
    // ==============================

    setActiveTab(
        tab: 'overview' | 'members' | 'tasks'
    ): void {

        this.activeTab.set(tab);

    }

    // ==============================
    // Project Status
    // ==============================

    getStatusLabel(status: string): string {

        return status === 'OnHold'
            ? 'On Hold'
            : status;

    }

    isOverdue(project: Project): boolean {

        if (
            project.status === 'Completed' ||
            project.status === 'Cancelled'
        ) {
            return false;
        }

        return new Date(project.dueDate).getTime()
            < Date.now();

    }

    // ==============================
    // Project Timeline
    // ==============================

    getDuration(project: Project): number {

        const startDate =
            new Date(project.startDate).getTime();

        const dueDate =
            new Date(project.dueDate).getTime();

        return Math.max(
            0,
            Math.ceil(
                (dueDate - startDate) / 86400000
            )
        );

    }

    getRemainingDays(project: Project): number {

        const dueDate =
            new Date(project.dueDate).getTime();

        return Math.max(
            0,
            Math.ceil(
                (dueDate - Date.now()) / 86400000
            )
        );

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

        if (error.status === 403) {

            return 'You do not have permission to access this project.';

        }

        if (error.status === 404) {

            return 'Project not found or unavailable.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        return 'Unable to load project details. Please try again.';

    }

}