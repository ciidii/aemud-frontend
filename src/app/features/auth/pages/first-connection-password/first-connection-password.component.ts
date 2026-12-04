import {ChangeDetectionStrategy, Component, inject, OnInit, signal} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {Router} from '@angular/router';
import {finalize, switchMap} from 'rxjs';
import {FormErrorService} from '../../../../core/services/form-error.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {focusFirstInvalidControl} from '../../../../core/utils/form-error.utils';
import {
  ValidationMessageComponent,
} from '../../../../shared/components/validation-message/validation-message.component';
import {UiButtonDirective, UiFormFieldComponent} from '../../../../shared/ui';
import {AuthFormShellComponent} from '../../layout/auth-form-shell/auth-form-shell.component';
import {AuthHttpService} from '../../services/auth-http.service';

export function passwordMatchValidator(controlName: string, matchingControlName: string): ValidatorFn {
  return (formGroup: AbstractControl): ValidationErrors | null => {
    const control = formGroup.get(controlName);
    const matchingControl = formGroup.get(matchingControlName);

    if (!control || !matchingControl) {
      return null;
    }

    const matchingVal = matchingControl.value;
    const isEmptyMatching = matchingVal === null || matchingVal === undefined || matchingVal === '';
    const existingErrors = matchingControl.errors ? { ...matchingControl.errors } : {};

    if (!isEmptyMatching && control.value !== matchingVal) {
      matchingControl.setErrors({ ...existingErrors, passwordMismatch: true }, { emitEvent: false });
      return { passwordMismatch: true };
    }

    if (existingErrors['passwordMismatch']) {
      delete existingErrors['passwordMismatch'];
      matchingControl.setErrors(
        Object.keys(existingErrors).length > 0 ? existingErrors : null,
        { emitEvent: false }
      );
    }

    return null;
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
    UiFormFieldComponent,
    UiButtonDirective,
    AuthFormShellComponent,
  ],
})
export class FirstConnectionPasswordComponent implements OnInit {
  formGroup!: FormGroup;
  readonly isLoading = signal(false);
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthHttpService);
  private sessionService = inject(SessionService);
  private router = inject(Router);
  private formErrorService = inject(FormErrorService);
  private toastService = inject(ToastService);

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
    this.formErrorService.clearServerErrors(this.formGroup);
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      this.toastService.validationWarning();
      queueMicrotask(() => focusFirstInvalidControl());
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
          this.toastService.success('Mot de passe défini avec succès ! Bienvenue dans votre espace.');
          this.router.navigateByUrl(this.sessionService.getDefaultLandingRoute());
        },
        error: err => {
          this.formErrorService.handleServerErrors(err, this.formGroup);
        },
      });
  }
}
