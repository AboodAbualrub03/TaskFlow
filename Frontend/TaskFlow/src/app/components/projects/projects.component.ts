import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { finalize } from 'rxjs';

import { ProjectsService } from '../../services/projects.service';
import { DashboardService } from '../../services/dashboard.service';
import { AuthService } from '../../services/auth.service';
import { ToastService } from '../../services/toast.service';

import { ProjectActionsComponent } from './project-actions/project-actions.component';
import { EditProjectComponent } from './edit-project/edit-project.component';
import { CreateProjectComponent } from './create-project/create-project.component';
import { DeleteProjectComponent } from './delete-project/delete-project.component';
import { RouterLink } from '@angular/router';
import { Project, ProjectSearch } from '../../interfaces/project.interface';
import { ProjectStatistics } from '../../interfaces/dashboard.interface';
import { List } from '../../interfaces/list.interface';
import { ProjectStatus } from '../../enums/project-status.enum';

@Component({
    selector: 'app-projects',
    imports: [
        FormsModule,
        DatePipe,
        RouterLink,
        CreateProjectComponent,
        ProjectActionsComponent,
        EditProjectComponent,
        DeleteProjectComponent
    ],
    templateUrl: './projects.component.html',
    styleUrl: './projects.component.scss'
})
export class ProjectsComponent implements OnInit {

    private _projectsService = inject(ProjectsService);
    private _dashboardService = inject(DashboardService);
    private _authService = inject(AuthService);
    private _toastService = inject(ToastService);

    projects = signal<Project[]>([]);

    pagination = signal<List<Project> | null>(null);

    statistics = signal<ProjectStatistics | null>(null);

    isLoading = signal(false);

    isStatisticsLoading = signal(false);

    isCreateProjectOpen = signal(false);

    selectedProject = signal<Project | null>(null);

    selectedDeleteProject = signal<Project | null>(null);

    openedActionsProjectId = signal<number | null>(null);

    errorMessage = signal('');

    statisticsError = signal('');

    searchObj: ProjectSearch = this.defaultSearch();

    statuses = [
        { value: ProjectStatus.Planned, label: 'Planned' },
        { value: ProjectStatus.Active, label: 'Active' },
        { value: ProjectStatus.OnHold, label: 'On Hold' },
        { value: ProjectStatus.Completed, label: 'Completed' },
        { value: ProjectStatus.Cancelled, label: 'Cancelled' }
    ];

    pageSizes = [6, 12, 24, 48];

    sortOptions = [
        { value: 'CreatedAt', label: 'Created date' },
        { value: 'Name', label: 'Project name' },
        { value: 'Status', label: 'Status' },
        { value: 'StartDate', label: 'Start date' },
        { value: 'DueDate', label: 'Due date' }
    ];

    get isAdmin(): boolean {

        return this._authService.getRole() === 'Admin';

    }

    private defaultSearch(): ProjectSearch {

        return {
            search: '',
            status: undefined,
            isOverdue: undefined,
            pageNumber: 1,
            pageSize: 6,
            sortBy: 'CreatedAt',
            sortDescending: true
        };

    }

    ngOnInit(): void {

        this.getProjects();

        this.getStatistics();

    }

    // ==============================
    // Projects
    // ==============================

    getProjects(): void {

        if (this.isLoading()) {
            return;
        }

        this.closeActions();

        this.isLoading.set(true);

        this.errorMessage.set('');

        this._projectsService.getByCriteria(this.searchObj)
            .pipe(
                finalize(() => this.isLoading.set(false))
            )
            .subscribe({

                next: response => {

                    this.projects.set(response.items);

                    this.pagination.set(response);

                },

                error: () => {

                    this.errorMessage.set(
                        'Unable to load projects. Please try again.'
                    );

                }

            });

    }

    // ==============================
    // Statistics
    // ==============================

    getStatistics(): void {

        if (this.isStatisticsLoading()) {
            return;
        }

        this.isStatisticsLoading.set(true);

        this.statisticsError.set('');

        this._dashboardService.getDashboard()
            .pipe(
                finalize(() => this.isStatisticsLoading.set(false))
            )
            .subscribe({

                next: response => {

                    this.statistics.set(
                        response.projectStatistics
                    );

                },

                error: () => {

                    this.statisticsError.set(
                        'Unable to load project statistics.'
                    );

                }

            });

    }

    // ==============================
    // Search & Filters
    // ==============================

    search(): void {

        if (this.isLoading() || this.modalOpen()) {
            return;
        }

        this.searchObj.pageNumber = 1;

        this.getProjects();

    }

    resetFilters(): void {

        if (this.isLoading() || this.modalOpen()) {
            return;
        }

        this.searchObj = this.defaultSearch();

        this.getProjects();

    }

    toggleSortDirection(): void {

        if (this.isLoading() || this.modalOpen()) {
            return;
        }

        this.searchObj.sortDescending =
            !this.searchObj.sortDescending;

        this.search();

    }

    // ==============================
    // Pagination
    // ==============================

    changePage(pageNumber: number): void {

        const page = this.pagination();

        if (
            this.isLoading() ||
            this.modalOpen() ||
            !page ||
            pageNumber < 1 ||
            pageNumber > page.totalPages
        ) {
            return;
        }

        this.searchObj.pageNumber = pageNumber;

        this.getProjects();

    }

    previousPage(): void {

        this.changePage(
            (this.searchObj.pageNumber ?? 1) - 1
        );

    }

    nextPage(): void {

        this.changePage(
            (this.searchObj.pageNumber ?? 1) + 1
        );

    }

    changePageSize(pageSize: number): void {

        if (this.isLoading() || this.modalOpen()) {
            return;
        }

        this.searchObj.pageSize = pageSize;

        this.search();

    }

    getFirstItem(): number {

        const page = this.pagination();

        if (!page || !page.items.length) {
            return 0;
        }

        return (page.pageNumber - 1) * page.pageSize + 1;

    }

    getLastItem(): number {

        const page = this.pagination();

        if (!page || !page.items.length) {
            return 0;
        }

        return this.getFirstItem() + page.items.length - 1;

    }

    // ==============================
    // Project Helpers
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

        return new Date(project.dueDate).getTime() < Date.now();

    }

    // ==============================
    // Modal Management
    // ==============================

    modalOpen(): boolean {

        return this.isCreateProjectOpen()
            || this.selectedProject() !== null
            || this.selectedDeleteProject() !== null;

    }

    // ==============================
    // Create Project
    // ==============================

    openCreateProject(): void {

        if (
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        if (!this.isAdmin) {

            this._toastService.warning(
                'You do not have permission to create projects.'
            );

            return;

        }

        this.closeActions();

        this.isCreateProjectOpen.set(true);

    }

    closeCreateProject(): void {

        this.isCreateProjectOpen.set(false);

    }

    onProjectCreated(project: Project): void {

        this.closeCreateProject();

        this._toastService.success(
            `Project "${project.name}" created successfully.`
        );

        this.resetFilters();

        this.getStatistics();

    }

    // ==============================
    // Project Actions
    // ==============================

    toggleActions(projectId: number): void {

        if (
            !this.isAdmin ||
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.openedActionsProjectId.update(id =>
            id === projectId ? null : projectId
        );

    }

    closeActions(): void {

        this.openedActionsProjectId.set(null);

    }

    // ==============================
    // Edit Project
    // ==============================

    openEditProject(project: Project): void {

        if (
            !this.isAdmin ||
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.closeActions();

        this.selectedProject.set(project);

    }

    closeEditProject(): void {

        this.selectedProject.set(null);

    }

    onProjectUpdated(): void {

        this.closeEditProject();

        this._toastService.success(
            'Project updated successfully.'
        );

        this.search();

        this.getStatistics();

    }

    // ==============================
    // Delete Project
    // ==============================

    openDeleteProject(project: Project): void {

        if (
            !this.isAdmin ||
            this.isLoading() ||
            this.isStatisticsLoading() ||
            this.modalOpen()
        ) {
            return;
        }

        this.closeActions();

        this.selectedDeleteProject.set(project);

    }

    closeDeleteProject(): void {

        this.selectedDeleteProject.set(null);

    }

    onProjectDeleted(projectId: number): void {

        const deletedProject = this.selectedDeleteProject();

        const projectName = deletedProject?.name
            ?? this.projects().find(p => p.id === projectId)?.name;

        const currentPage = this.searchObj.pageNumber ?? 1;

        const isLastProjectOnPage =
            this.projects().length === 1 &&
            this.projects()[0].id === projectId;

        this.closeDeleteProject();

        this.closeActions();

        if (isLastProjectOnPage && currentPage > 1) {

            this.searchObj.pageNumber = currentPage - 1;

        }

        this._toastService.success(
            projectName
                ? `Project "${projectName}" deleted successfully.`
                : 'Project deleted successfully.'
        );

        this.getProjects();

        this.getStatistics();

    }

}