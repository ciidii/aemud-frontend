import {ChangeDetectionStrategy, Component, inject, OnInit, signal} from '@angular/core';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router} from '@angular/router';
import {finalize} from 'rxjs';
import {FormErrorService} from '../../../../core/services/form-error.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {focusFirstInvalidControl} from '../../../../core/utils/form-error.utils';
import {
  ValidationMessageComponent,
} from '../../../../shared/components/validation-message/validation-message.component';
import {UiButtonDirective, UiFormFieldComponent} from '../../../../shared/ui';
import {UserService} from '../../../user/services/user.service';
import {AuthFormShellComponent} from '../../layout/auth-form-shell/auth-form-shell.component';
import {AuthHttpService} from '../../services/auth-http.service';
import {passwordMatchValidator} from '../first-connection-password/first-connection-password.component';

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    ValidationMessageComponent,
    UiFormFieldComponent,
    UiButtonDirective,
    AuthFormShellComponent,
  ],
})
export class ChangePasswordComponent implements OnInit {
  formGroup!: FormGroup;
  readonly isLoading = signal(false);

  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthHttpService);
  private userService = inject(UserService);
  private sessionService = inject(SessionService);
  private formErrorService = inject(FormErrorService);
  private toastService = inject(ToastService);

  ngOnInit(): void {
    this.formGroup = this.formBuilder.group(
      {
        oldPassword: ['', [Validators.required]],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: passwordMatchValidator('newPassword', 'confirmPassword') }
    );
  }

  handleChangePassword(): void {
    this.formErrorService.clearServerErrors(this.formGroup);
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      this.toastService.validationWarning();
      queueMicrotask(() => focusFirstInvalidControl());
      return;
    }
    const currentUser = this.sessionService.getCurrentUser();
    if (!currentUser?.id) {
      this.toastService.warning('Veuillez vous reconnecter pour modifier votre mot de passe.');
      this.router.navigateByUrl('/auth/login');
      return;
    }

    this.isLoading.set(true);
    const { oldPassword, newPassword, confirmPassword } = this.formGroup.value;

    this.userService
      .changePassword(currentUser.id, {
        oldPassword,
        password: newPassword,
        confirmPassword,
      })
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.toastService.success('Mot de passe changé avec succès ! Veuillez vous reconnecter.');
          this.authService.logout().subscribe();
        },
        error: err => {
          this.formErrorService.handleServerErrors(err, this.formGroup);
        },
      });
  }
}
