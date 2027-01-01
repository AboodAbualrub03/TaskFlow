import {
    Component,
    inject
} from '@angular/core';

import {
    ToastService
} from '../../../services/toast.service';

@Component({
    selector: 'app-toast',
    templateUrl: './toast.component.html',
    styleUrl: './toast.component.scss'
})
export class ToastComponent {

    private _toastService = inject(ToastService);

    readonly toasts = this._toastService.toasts;

    removeToast(id: number): void {

        this._toastService.remove(id);

    }

}