import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';

import { environment } from '../../environments/environment';

import {
    User,
    UserSearch,
    CreateUser,
    UpdateUser,
    UpdateUserRole,
    UpdateUserStatus
} from '../interfaces/user.interface';

import { List } from '../interfaces/list.interface';

@Injectable({
    providedIn: 'root'
})
export class UsersService {

    private _http = inject(HttpClient);

    private apiUrl = environment.apiUrl + "/Users";

    getByCriteria(searchObj: UserSearch) {

        let params = new HttpParams();

        if (searchObj.search?.trim()) {
            params = params.set("Search", searchObj.search.trim());
        }

        if (searchObj.role != null) {
            params = params.set("Role", searchObj.role);
        }

        if (searchObj.isActive != null) {
            params = params.set("IsActive", searchObj.isActive);
        }

        params = params.set("PageNumber", searchObj.pageNumber ?? 1);

        params = params.set("PageSize", searchObj.pageSize ?? 10);

        params = params.set("SortBy", searchObj.sortBy ?? "CreatedAt");

        params = params.set(
            "SortDescending",
            searchObj.sortDescending ?? true
        );

        return this._http.get<List<User>>(this.apiUrl, { params });

    }

    getById(id: number) {

        return this._http.get<User>(this.apiUrl + `/${id}`);

    }

    getMe() {

        return this._http.get<User>(this.apiUrl + "/me");

    }

    create(user: CreateUser) {

        return this._http.post<User>(this.apiUrl, user);

    }

    update(id: number, user: UpdateUser) {

        return this._http.put<User>(
            this.apiUrl + `/${id}`,
            user
        );

    }

    updateRole(id: number, user: UpdateUserRole) {

        return this._http.patch<void>(
            this.apiUrl + `/${id}/role`,
            user
        );

    }

    updateStatus(id: number, user: UpdateUserStatus) {

        return this._http.patch<void>(
            this.apiUrl + `/${id}/status`,
            user
        );

    }

}