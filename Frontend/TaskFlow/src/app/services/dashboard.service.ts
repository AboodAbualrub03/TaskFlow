import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Dashboard } from '../interfaces/dashboard.interface';

@Injectable({
    providedIn: 'root'
})
export class DashboardService {

    private _http = inject(HttpClient);

    private apiUrl = environment.apiUrl + "/Dashboard";

    getDashboard() {

        return this._http.get<Dashboard>(this.apiUrl);

    }

}