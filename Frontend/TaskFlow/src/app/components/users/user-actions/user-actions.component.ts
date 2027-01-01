import {
    Component,
    ElementRef,
    HostListener,
    inject,
    input,
    output,
    signal
} from '@angular/core';

import { User } from '../../../interfaces/user.interface';

@Component({
    selector: 'app-user-actions',
    templateUrl: './user-actions.component.html',
    styleUrl: './user-actions.component.scss'
})
export class UserActionsComponent {

    private _elementRef = inject(ElementRef<HTMLElement>);

    user = input.required<User>();

    isOpen = input(false);

    disabled = input(false);

    toggleRequested = output<number>();

    closed = output<void>();

    changeRoleRequested = output<User>();

    changeStatusRequested = output<User>();

    menuPosition = signal({
        top: 0,
        left: 0
    });

    toggleMenu(event: MouseEvent) {

        if (this.disabled()) {
            return;
        }

        event.stopPropagation();

        if (!this.isOpen()) {

            const button =
                event.currentTarget as HTMLElement;

            const rect =
                button.getBoundingClientRect();

            const menuWidth = 230;

            const menuHeight = 150;

            const gap = 8;

            const left = Math.max(
                gap,
                rect.right - menuWidth
            );

            const top =
                rect.bottom + menuHeight + gap
                    <= window.innerHeight
                    ? rect.bottom + gap
                    : Math.max(
                        gap,
                        rect.top - menuHeight - gap
                    );

            this.menuPosition.set({
                top,
                left
            });

        }

        this.toggleRequested.emit(
            this.user().id
        );

    }

    changeRole() {

        if (this.disabled()) {
            return;
        }

        this.closed.emit();

        this.changeRoleRequested.emit(
            this.user()
        );

    }

    changeStatus() {

        if (this.disabled()) {
            return;
        }

        this.closed.emit();

        this.changeStatusRequested.emit(
            this.user()
        );

    }

    // Close when clicking outside

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent) {

        if (!this.isOpen()) {
            return;
        }

        const target = event.target as Node;

        if (
            !this._elementRef.nativeElement.contains(target)
        ) {

            this.closed.emit();

        }

    }

    // Close when pressing Escape

    @HostListener('document:keydown.escape')
    onEscape() {

        if (this.isOpen()) {

            this.closed.emit();

        }

    }

    // Close when resizing the window

    @HostListener('window:resize')
    onResize() {

        if (this.isOpen()) {

            this.closed.emit();

        }

    }

    // Close when scrolling

    @HostListener('document:scroll')
    onScroll() {

        if (this.isOpen()) {

            this.closed.emit();

        }

    }

}