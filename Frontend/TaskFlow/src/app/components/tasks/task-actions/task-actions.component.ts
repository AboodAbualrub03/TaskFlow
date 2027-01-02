
import {
    Component,
    input,
    output,
    computed,
    inject,
    ElementRef,
    HostListener
} from '@angular/core';

import { Task } from '../../../interfaces/task.interface';

@Component({
    selector: 'app-task-actions',
    imports: [],
    templateUrl: './task-actions.component.html',
    styleUrl: './task-actions.component.scss'
})
export class TaskActionsComponent {

    private _elementRef = inject(ElementRef<HTMLElement>);

    // ==============================
    // Inputs
    // ==============================

    task = input.required<Task>();

    isOpen = input<boolean>(false);

    disabled = input<boolean>(false);

    canView = input<boolean>(true);

    canEdit = input<boolean>(false);

    canAssign = input<boolean>(false);

    canUpdateStatus = input<boolean>(false);

    canDelete = input<boolean>(false);

    // ==============================
    // Outputs
    // ==============================

    toggleRequested = output<number>();

    closed = output<void>();

    viewRequested = output<Task>();

    editRequested = output<Task>();

    assignRequested = output<Task>();

    updateStatusRequested = output<Task>();

    deleteRequested = output<Task>();

    // ==============================
    // Computed Values
    // ==============================

    hasManagementActions = computed(() =>

        this.canEdit() ||

        this.canAssign() ||

        this.canUpdateStatus() ||

        this.canDelete()

    );

    hasAvailableActions = computed(() =>

        this.canView() ||

        this.hasManagementActions()

    );

    // ==============================
    // Toggle Dropdown
    // ==============================

    toggleActions(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            !this.hasAvailableActions()
        ) {
            return;
        }

        this.toggleRequested.emit(
            this.task().id
        );

    }

    // ==============================
    // Close Dropdown
    // ==============================

    closeActions(): void {

        if (!this.isOpen()) {
            return;
        }

        this.closed.emit();

    }

    // ==============================
    // View Task Details
    // ==============================

    viewTask(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            !this.isOpen() ||
            !this.canView()
        ) {
            return;
        }

        this.closeActions();

        this.viewRequested.emit(
            this.task()
        );

    }

    // ==============================
    // Edit Task
    // ==============================

    editTask(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            !this.isOpen() ||
            !this.canEdit()
        ) {
            return;
        }

        this.closeActions();

        this.editRequested.emit(
            this.task()
        );

    }

    // ==============================
    // Assign Task
    // ==============================

    assignTask(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            !this.isOpen() ||
            !this.canAssign()
        ) {
            return;
        }

        this.closeActions();

        this.assignRequested.emit(
            this.task()
        );

    }

    // ==============================
    // Update Task Status
    // ==============================

    updateStatus(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            !this.isOpen() ||
            !this.canUpdateStatus()
        ) {
            return;
        }

        this.closeActions();

        this.updateStatusRequested.emit(
            this.task()
        );

    }

    // ==============================
    // Delete Task
    // ==============================

    deleteTask(event: MouseEvent): void {

        event.stopPropagation();

        if (
            this.disabled() ||
            !this.isOpen() ||
            !this.canDelete()
        ) {
            return;
        }

        this.closeActions();

        this.deleteRequested.emit(
            this.task()
        );

    }

    // ==============================
    // Close On Outside Click
    // ==============================

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent): void {

        if (!this.isOpen()) {
            return;
        }

        const target = event.target;

        if (
            target instanceof Node &&
            !this._elementRef.nativeElement.contains(target)
        ) {

            this.closeActions();

        }

    }

    // ==============================
    // Close On Escape
    // ==============================

    @HostListener('document:keydown.escape')
    onEscape(): void {

        this.closeActions();

    }

}
