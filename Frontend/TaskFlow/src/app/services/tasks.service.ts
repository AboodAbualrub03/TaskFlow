import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { environment } from '../../environments/environment';

import {
    Task,
    TaskSearch,
    CreateTask,
    UpdateTask,
    UpdateTaskStatus
} from '../interfaces/task.interface';

import { List } from '../interfaces/list.interface';

@Injectable({
    providedIn: 'root'
})
export class TasksService {

    private _http = inject(HttpClient);

    private apiUrl = environment.apiUrl + '/Tasks';

    // ==============================
    // Get Tasks By Criteria
    // ==============================

    getByCriteria(searchObj: TaskSearch) {

        let params = new HttpParams();

        if (searchObj.search?.trim()) {

            params = params.set(
                'Search',
                searchObj.search.trim()
            );

        }

        if (searchObj.projectId != null) {

            params = params.set(
                'ProjectId',
                searchObj.projectId
            );

        }

        if (searchObj.status != null) {

            params = params.set(
                'Status',
                searchObj.status
            );

        }

        if (searchObj.priority != null) {

            params = params.set(
                'Priority',
                searchObj.priority
            );

        }

        if (searchObj.assignedToUserId != null) {

            params = params.set(
                'AssignedToUserId',
                searchObj.assignedToUserId
            );

        }

        if (searchObj.isAssigned != null) {

            params = params.set(
                'IsAssigned',
                searchObj.isAssigned
            );

        }

        if (searchObj.isOverdue != null) {

            params = params.set(
                'IsOverdue',
                searchObj.isOverdue
            );

        }

        if (searchObj.dueDateFrom) {

            params = params.set(
                'DueDateFrom',
                searchObj.dueDateFrom
            );

        }

        if (searchObj.dueDateTo) {

            params = params.set(
                'DueDateTo',
                searchObj.dueDateTo
            );

        }

        // ==============================
        // Pagination & Sorting
        // ==============================

        params = params
            .set(
                'PageNumber',
                searchObj.pageNumber ?? 1
            )
            .set(
                'PageSize',
                searchObj.pageSize ?? 10
            )
            .set(
                'SortBy',
                searchObj.sortBy ?? 'CreatedAt'
            )
            .set(
                'SortDescending',
                searchObj.sortDescending ?? true
            );

        return this._http.get<List<Task>>(
            this.apiUrl,
            { params }
        );

    }

    // ==============================
    // Get Task By ID
    // ==============================

    getById(id: number) {

        return this._http.get<Task>(
            this.apiUrl + `/${id}`
        );

    }

    // ==============================
    // Create Task
    // ==============================

    create(task: CreateTask) {

        return this._http.post<Task>(
            this.apiUrl,
            task
        );

    }

    // ==============================
    // Update Task
    // ==============================

    update(id: number, task: UpdateTask) {

        return this._http.put<void>(
            this.apiUrl + `/${id}`,
            task
        );

    }

    // ==============================
    // Update Task Status
    // ==============================

    updateStatus(
        id: number,
        task: UpdateTaskStatus
    ) {

        return this._http.patch<void>(
            this.apiUrl + `/${id}/status`,
            task
        );

    }

    // ==============================
    // Delete Task
    // ==============================

    delete(id: number) {

        return this._http.delete<void>(
            this.apiUrl + `/${id}`
        );

    }

}