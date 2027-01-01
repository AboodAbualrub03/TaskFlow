import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../../environments/environment';

import {
    ProjectMember,
    AddProjectMember,
    UpdateProjectMemberRole
} from '../interfaces/project-member.interface';

@Injectable({
    providedIn: 'root'
})
export class ProjectMembersService {

    private _http = inject(HttpClient);

    private apiUrl = environment.apiUrl + "/Projects";

    getAll(projectId: number) {

        return this._http.get<ProjectMember[]>(
            this.apiUrl + `/${projectId}/members`
        );

    }

    getById(projectId: number, userId: number) {

        return this._http.get<ProjectMember>(
            this.apiUrl + `/${projectId}/members/${userId}`
        );

    }

    add(projectId: number, member: AddProjectMember) {

        return this._http.post<ProjectMember>(
            this.apiUrl + `/${projectId}/members`,
            member
        );

    }

    updateRole(
        projectId: number,
        userId: number,
        member: UpdateProjectMemberRole
    ) {

        return this._http.patch<void>(
            this.apiUrl + `/${projectId}/members/${userId}/role`,
            member
        );

    }

    delete(projectId: number, userId: number) {

        return this._http.delete<void>(
            this.apiUrl + `/${projectId}/members/${userId}`
        );

    }

}