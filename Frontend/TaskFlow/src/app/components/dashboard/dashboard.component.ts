import { Component, inject, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { finalize } from 'rxjs';

import { AuthService } from '../../services/auth.service';
import { DashboardService } from '../../services/dashboard.service';
import { Dashboard } from '../../interfaces/dashboard.interface';

@Component({
    selector: 'app-dashboard',
    imports: [DatePipe],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {

    private _authService = inject(AuthService);
    private _dashboardService = inject(DashboardService);

    currentUser = this._authService.getSession();

    dashboard = signal<Dashboard | null>(null);

    isLoading = signal(false);

    errorMessage = signal('');

    ngOnInit(): void {

        this.getDashboard();

    }

    getDashboard() {

        if (this.isLoading()) {
            return;
        }

        this.isLoading.set(true);
        this.errorMessage.set('');

        this._dashboardService.getDashboard()
            .pipe(
                finalize(() => {
                    this.isLoading.set(false);
                })
            )
            .subscribe({

                next: (response) => {

                    this.dashboard.set(response);

                },

                error: () => {

                    this.errorMessage.set(
                        'Unable to load dashboard data.'
                    );

                }

            });

    }

    getPercentage(value: number, total: number): number {

        if (total === 0) {
            return 0;
        }

        return Math.round((value / total) * 100);

    }

    refreshDashboard() {

        this.getDashboard();

    }

}