import { TaskStatus } from '../enums/task-status.enum';
import { TaskPriority } from '../enums/task-priority.enum';
import { PaginationSearch } from './list.interface';

export interface Task {

    id: number;
    title: string;
    description: string | null;
    status: string;
    priority: string;
    dueDate: string | null;
    projectId: number;
    projectName: string;
    assignedToUserId: number | null;
    assignedToUserName: string | null;
    createdByUserId: number;
    createdByUserName: string;
    createdAt: string;
    updatedAt: string | null;
    completedAt: string | null;

}

export interface TaskSearch extends PaginationSearch {

    search?: string;
    projectId?: number;
    status?: TaskStatus;
    priority?: TaskPriority;
    assignedToUserId?: number;
    isAssigned?: boolean;
    isOverdue?: boolean;
    dueDateFrom?: string;
    dueDateTo?: string;

}

export interface CreateTask {

    title: string;
    description?: string | null;
    projectId: number;
    assignedToUserId?: number | null;
    priority: TaskPriority;
    dueDate?: string | null;

}

export interface UpdateTask {

    title: string;
    description?: string | null;
    status: TaskStatus;
    priority: TaskPriority;
    dueDate?: string | null;
    assignedToUserId?: number | null;

}

export interface UpdateTaskStatus {

    status: TaskStatus;

}