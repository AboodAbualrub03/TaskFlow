import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { environment } from '../../environments/environment';

import {
    Project,
    ProjectSearch,
    CreateProject,
    UpdateProject
} from '../interfaces/project.interface';

import { List } from '../interfaces/list.interface';

@Injectable({
    providedIn: 'root'
})
export class ProjectsService {

    private _http = inject(HttpClient);

    private apiUrl = environment.apiUrl + "/Projects";

    getByCriteria(searchObj: ProjectSearch) {

        let params = new HttpParams();

        if (searchObj.search?.trim()) {
            params = params.set(
                "Search",
                searchObj.search.trim()
            );
        }

        if (searchObj.status != null) {
            params = params.set(
                "Status",
                searchObj.status
            );
        }

        if (searchObj.createdByUserId != null) {
            params = params.set(
                "CreatedByUserId",
                searchObj.createdByUserId
            );
        }

        if (searchObj.isOverdue != null) {
            params = params.set(
                "IsOverdue",
                searchObj.isOverdue
            );
        }

        if (searchObj.startDateFrom) {
            params = params.set(
                "StartDateFrom",
                searchObj.startDateFrom
            );
        }

        if (searchObj.startDateTo) {
            params = params.set(
                "StartDateTo",
                searchObj.startDateTo
            );
        }

        if (searchObj.dueDateFrom) {
            params = params.set(
                "DueDateFrom",
                searchObj.dueDateFrom
            );
        }

        if (searchObj.dueDateTo) {
            params = params.set(
                "DueDateTo",
                searchObj.dueDateTo
            );
        }

        params = params.set(
            "PageNumber",
            searchObj.pageNumber ?? 1
        );

        params = params.set(
            "PageSize",
            searchObj.pageSize ?? 10
        );

        params = params.set(
            "SortBy",
            searchObj.sortBy ?? "CreatedAt"
        );

        params = params.set(
            "SortDescending",
            searchObj.sortDescending ?? true
        );

        return this._http.get<List<Project>>(
            this.apiUrl,
            { params }
        );
    }

    getById(id: number) {

        return this._http.get<Project>(
            this.apiUrl + `/${id}`
        );
    }

    create(project: CreateProject) {

        return this._http.post<Project>(
            this.apiUrl,
            project
        );
    }

    update(id: number, project: UpdateProject) {

        return this._http.put<Project>(
            this.apiUrl + `/${id}`,
            project
        );
    }

    delete(id: number) {

        return this._http.delete<void>(
            this.apiUrl + `/${id}`
        );
    }
}