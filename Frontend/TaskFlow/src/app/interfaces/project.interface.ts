import { ProjectStatus } from '../enums/project-status.enum';
import { PaginationSearch } from './list.interface';

export interface Project {

    id: number;
    name: string;
    description: string | null;
    startDate: string;
    dueDate: string;
    status: string;
    createdByUserId: number;
    createdByUserName: string;
    createdAt: string;

}

export interface ProjectSearch extends PaginationSearch {

    search?: string;
    status?: ProjectStatus;
    createdByUserId?: number;
    isOverdue?: boolean;
    startDateFrom?: string;
    startDateTo?: string;
    dueDateFrom?: string;
    dueDateTo?: string;

}

export interface CreateProject {

    name: string;
    description?: string | null;
    startDate: string;
    dueDate: string;

}

export interface UpdateProject {

    name: string;
    description?: string | null;
    startDate: string;
    dueDate: string;
    status: ProjectStatus;

}