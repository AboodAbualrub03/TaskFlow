import {
    Component,
    input,
    output,
    HostListener,
    ElementRef,
    inject
} from '@angular/core';

import { ProjectMember } from '../../../../interfaces/project-member.interface';

@Component({
    selector: 'app-project-member-actions',
    imports: [],
    templateUrl: './project-member-actions.component.html',
    styleUrl: './project-member-actions.component.scss'
})
export class ProjectMemberActionsComponent {

    private _elementRef = inject(ElementRef);

    // ==============================
    // Inputs
    // ==============================

    member = input.required<ProjectMember>();

    isOpen = input(false);

    disabled = input(false);

    canChangeRole = input(false);

    canRemove = input(false);

    // ==============================
    // Outputs
    // ==============================

    toggleRequested = output<number>();

    closed = output<void>();

    changeRoleRequested = output<ProjectMember>();

    removeRequested = output<ProjectMember>();

    // ==============================
    // Toggle Actions
    // ==============================

    toggleActions(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            (!this.canChangeRole() && !this.canRemove())
        ) {
            return;
        }

        this.toggleRequested.emit(this.member().userId);

    }

    // ==============================
    // Change Project Role
    // ==============================

    changeRole(event: MouseEvent): void {

        event.stopPropagation();

        if (this.disabled() || !this.canChangeRole()) {
            return;
        }

        this.closed.emit();

        this.changeRoleRequested.emit(this.member());

    }

    // ==============================
    // Remove Member
    // ==============================

    removeMember(event: MouseEvent): void {

        event.stopPropagation();

        if (this.disabled() || !this.canRemove()) {
            return;
        }

        this.closed.emit();

        this.removeRequested.emit(this.member());

    }

    // ==============================
    // Close On Outside Click
    // ==============================

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {

        if (!this.isOpen()) {
            return;
        }

        if (
            !this._elementRef.nativeElement.contains(event.target)
        ) {

            this.closed.emit();

        }

    }

    // ==============================
    // Close On Escape
    // ==============================

    @HostListener('document:keydown.escape')
    onEscape(): void {

        if (this.isOpen()) {

            this.closed.emit();

        }

    }

}