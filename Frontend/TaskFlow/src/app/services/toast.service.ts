import { Injectable, signal } from '@angular/core';

import {
    Toast,
    ToastType
} from '../interfaces/toast.interface';

@Injectable({
    providedIn: 'root'
})
export class ToastService {

    private _toasts = signal<Toast[]>([]);

    private _nextId = 0;

    private _timers = new Map<
        number,
        ReturnType<typeof setTimeout>
    >();

    readonly toasts = this._toasts.asReadonly();

    // Show Toast

    show(
        type: ToastType,
        title: string,
        message: string,
        duration: number = 5000
    ): void {

        const id = ++this._nextId;

        const toast: Toast = {
            id,
            type,
            title,
            message,
            duration
        };

        this._toasts.update(
            toasts => [...toasts, toast]
        );

        if (duration > 0) {

            const timer = setTimeout(() => {

                this.remove(id);

            }, duration);

            this._timers.set(id, timer);

        }

    }

    // Success Toast

    success(
        message: string,
        title: string = 'Success',
        duration: number = 5000
    ): void {

        this.show(
            'success',
            title,
            message,
            duration
        );

    }

    // Error Toast

    error(
        message: string,
        title: string = 'Error',
        duration: number = 5000
    ): void {

        this.show(
            'error',
            title,
            message,
            duration
        );

    }

    // Warning Toast

    warning(
        message: string,
        title: string = 'Warning',
        duration: number = 5000
    ): void {

        this.show(
            'warning',
            title,
            message,
            duration
        );

    }

    // Information Toast

    info(
        message: string,
        title: string = 'Information',
        duration: number = 5000
    ): void {

        this.show(
            'info',
            title,
            message,
            duration
        );

    }

    // Remove Toast

    remove(id: number): void {

        const timer = this._timers.get(id);

        if (timer !== undefined) {

            clearTimeout(timer);

            this._timers.delete(id);

        }

        this._toasts.update(
            toasts => toasts.filter(
                toast => toast.id !== id
            )
        );

    }

    // Clear All Toasts

    clear(): void {

        this._timers.forEach(timer => {

            clearTimeout(timer);

        });

        this._timers.clear();

        this._toasts.set([]);

    }

}