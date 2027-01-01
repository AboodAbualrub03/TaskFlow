import {
    Component,
    inject,
    signal,
    input,
    output,
    OnInit
} from '@angular/core';

import {
    FormBuilder,
    ReactiveFormsModule,
    Validators
} from '@angular/forms';

import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';

import { UsersService } from '../../../services/users.service';

import {
    User,
    UpdateUser
} from '../../../interfaces/user.interface';

@Component({
    selector: 'app-edit-user',
    imports: [ReactiveFormsModule],
    templateUrl: './edit-user.component.html',
    styleUrl: './edit-user.component.scss'
})
export class EditUserComponent implements OnInit {

    private _formBuilder = inject(FormBuilder);
    private _usersService = inject(UsersService);

    user = input.required<User>();

    closed = output<void>();

    userUpdated = output<void>();

    isSaving = signal(false);

    errorMessage = signal('');

    userForm = this._formBuilder.nonNullable.group({

        firstName: [
            '',
            [
                Validators.required,
                Validators.minLength(2),
                Validators.maxLength(50),
                Validators.pattern(/\S/)
            ]
        ],

        lastName: [
            '',
            [
                Validators.required,
                Validators.minLength(2),
                Validators.maxLength(50),
                Validators.pattern(/\S/)
            ]
        ],

        email: [
            '',
            [
                Validators.required,
                Validators.email,
                Validators.maxLength(150)
            ]
        ]

    });

    ngOnInit(): void {

        this.loadUser();

    }

    // Load Current User Information

    loadUser() {

        const user = this.user();

        this.userForm.patchValue({

            firstName: user.firstName,

            lastName: user.lastName,

            email: user.email

        });

    }

    // Close Modal

    close() {

        if (this.isSaving()) {
            return;
        }

        this.closed.emit();

    }

    // Get User Initials

    getInitials(): string {

        const user = this.user();

        return (
            user.firstName.charAt(0) +
            user.lastName.charAt(0)
        ).toUpperCase();

    }

    // Form Validation

    isInvalid(
        controlName: keyof typeof this.userForm.controls
    ): boolean {

        const control = this.userForm.controls[controlName];

        return control.invalid &&
            (control.touched || control.dirty);

    }

    // Check If Information Has Changed

    hasChanges(): boolean {

        const user = this.user();

        const formValue = this.userForm.getRawValue();

        return (

            formValue.firstName.trim() !== user.firstName ||

            formValue.lastName.trim() !== user.lastName ||

            formValue.email.trim() !== user.email

        );

    }

    // Update User

    updateUser() {

        if (this.isSaving()) {
            return;
        }

        this.errorMessage.set('');

        const controls = this.userForm.controls;

        controls.firstName.setValue(
            controls.firstName.value.trim()
        );

        controls.lastName.setValue(
            controls.lastName.value.trim()
        );

        controls.email.setValue(
            controls.email.value.trim()
        );

        if (this.userForm.invalid) {

            this.userForm.markAllAsTouched();

            return;

        }

        if (!this.hasChanges()) {

            this.close();

            return;

        }

        const userId = this.user().id;

        const updatedUser: UpdateUser =
            this.userForm.getRawValue();

        this.isSaving.set(true);

        this.userForm.disable();

        this._usersService.update(userId, updatedUser)
            .pipe(
                finalize(() => {

                    this.isSaving.set(false);

                    this.userForm.enable();

                })
            )
            .subscribe({

                next: () => {

                    this.userUpdated.emit();

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    // Handle Backend Errors

    private getErrorMessage(
        error: HttpErrorResponse
    ): string {

        if (error.status === 0) {

            return 'Unable to connect to the server.';

        }

        if (typeof error.error?.message === 'string') {

            return error.error.message;

        }

        if (error.error?.errors) {

            const messages = Object.values(
                error.error.errors
            ).flat();

            const message = messages.find(
                item => typeof item === 'string'
            );

            if (typeof message === 'string') {

                return message;

            }

        }

        return 'Unable to update user. Please try again.';

    }

}