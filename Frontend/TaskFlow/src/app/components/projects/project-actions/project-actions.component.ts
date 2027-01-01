import {
    Component,
    input,
    output,
    ElementRef,
    inject,
    HostListener
} from '@angular/core';

import { Project } from '../../../interfaces/project.interface';

@Component({
    selector: 'app-project-actions',
    templateUrl: './project-actions.component.html',
    styleUrl: './project-actions.component.scss'
})
export class ProjectActionsComponent {

    private _elementRef = inject(ElementRef);

    project = input.required<Project>();

    isOpen = input(false);

    disabled = input(false);

    canEdit = input(false);

    canDelete = input(false);

    toggleRequested = output<number>();

    closed = output<void>();

    editRequested = output<Project>();

    deleteRequested = output<Project>();

    toggleMenu(): void {

        if (this.disabled()) {
            return;
        }

        this.toggleRequested.emit(
            this.project().id
        );

    }

    editProject(): void {

        if (this.disabled() || !this.canEdit()) {
            return;
        }

        this.closed.emit();

        this.editRequested.emit(
            this.project()
        );

    }

    deleteProject(): void {

        if (this.disabled() || !this.canDelete()) {
            return;
        }

        this.closed.emit();

        this.deleteRequested.emit(
            this.project()
        );

    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {

        if (
            this.isOpen() &&
            !this._elementRef.nativeElement.contains(event.target)
        ) {

            this.closed.emit();

        }

    }

    @HostListener('document:keydown.escape')
    onEscape(): void {

        if (this.isOpen()) {

            this.closed.emit();

        }

    }

}