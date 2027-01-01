import {
    Component,
    inject,
    signal,
    output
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
    CreateUser
} from '../../../interfaces/user.interface';

import { UserRole } from '../../../enums/user-role.enum';

@Component({
    selector: 'app-create-user',
    imports: [ReactiveFormsModule],
    templateUrl: './create-user.component.html',
    styleUrl: './create-user.component.scss'
})
export class CreateUserComponent {

    private _formBuilder = inject(FormBuilder);
    private _usersService = inject(UsersService);

    closed = output<void>();

    userCreated = output<User>();

    isSaving = signal(false);

    showPassword = signal(false);

    errorMessage = signal('');

    roles = [
        { value: UserRole.Admin, label: 'Admin' },
        { value: UserRole.Manager, label: 'Manager' },
        { value: UserRole.Employee, label: 'Employee' }
    ];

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
        ],

        password: [
            '',
            [
                Validators.required,
                Validators.minLength(12),
                Validators.maxLength(128)
            ]
        ],

        role: [
            UserRole.Employee,
            Validators.required
        ]

    });

    togglePassword() {

        this.showPassword.update(value => !value);

    }

    close() {

        if (this.isSaving()) {
            return;
        }

        this.closed.emit();

    }

    isInvalid(controlName: keyof typeof this.userForm.controls): boolean {

        const control = this.userForm.controls[controlName];

        return control.invalid &&
            (control.touched || control.dirty);

    }

    createUser() {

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

        const user: CreateUser = this.userForm.getRawValue();

        this.isSaving.set(true);

        this.userForm.disable();

        this._usersService.create(user)
            .pipe(
                finalize(() => {

                    this.isSaving.set(false);

                    this.userForm.enable();

                })
            )
            .subscribe({

                next: (response) => {

                    this.userCreated.emit(response);

                },

                error: (error: HttpErrorResponse) => {

                    this.errorMessage.set(
                        this.getErrorMessage(error)
                    );

                }

            });

    }

    private getErrorMessage(error: HttpErrorResponse): string {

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

        return 'Unable to create user. Please try again.';

    }

}