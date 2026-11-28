import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, switchMap } from 'rxjs';
import { FormErrorService } from '../../../../core/services/form-error.service';
import {
  ValidationMessageComponent,
} from '../../../../shared/components/validation-message/validation-message.component';
import { UiButtonDirective, UiCardComponent, UiFormFieldComponent } from '../../../../shared/ui';
import { AuthHttpService } from '../../services/auth-http.service';

// Custom Validator
export function passwordMatchValidator(controlName: string, matchingControlName: string): ValidatorFn {
  return (formGroup: AbstractControl): ValidationErrors | null => {
    const control = formGroup.get(controlName);
    const matchingControl = formGroup.get(matchingControlName);

    if (matchingControl?.errors && !matchingControl.errors['passwordMismatch']) {
      return null;
    }

    if (control?.value !== matchingControl?.value) {
      matchingControl?.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    } else {
      matchingControl?.setErrors(null);
      return null;
    }
  };
}

@Component({
  selector: 'app-first-connection-password',
  templateUrl: './first-connection-password.component.html',
  styleUrls: ['./first-connection-password.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ValidationMessageComponent,
    UiCardComponent,
    UiFormFieldComponent,
    UiButtonDirective,
  ],
})
export class FirstConnectionPasswordComponent implements OnInit {
  formGroup!: FormGroup;
  readonly isLoading = signal(false);
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthHttpService);
  private router = inject(Router);
  private formErrorService = inject(FormErrorService);

  ngOnInit(): void {
    this.formGroup = this.formBuilder.group(
      {
        password: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordMatchValidator('password', 'confirmPassword') }
    );
  }

  handlePasswordChange(): void {
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    const { password, confirmPassword } = this.formGroup.value;

    this.authService
      .changePassword(password, confirmPassword)
      .pipe(
        switchMap(() => this.authService.getMe()),
        finalize(() => {
          this.isLoading.set(false);
        })
      )
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/members/list-members');
        },
        error: err => {
          this.formErrorService.handleServerErrors(err, this.formGroup);
        },
      });
  }
}
