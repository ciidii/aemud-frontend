import {AsyncPipe} from '@angular/common';
import {HttpErrorResponse} from '@angular/common/http';
import {ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {
  LucideCircleAlert,
  LucideEye,
  LucideEyeOff,
  LucideLock,
  LucideUser,
} from '@lucide/angular';
import {BehaviorSubject, finalize, switchMap} from 'rxjs';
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

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    AsyncPipe,
    ValidationMessageComponent,
    UiFormFieldComponent,
    UiButtonDirective,
    AuthFormShellComponent,
    LucideUser,
    LucideLock,
    LucideEye,
    LucideEyeOff,
    LucideCircleAlert,
  ],
})
export class LoginComponent implements OnInit {
  formGroup!: FormGroup;
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthHttpService);
  private sessionService = inject(SessionService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private formErrorService = inject(FormErrorService);
  private destroyRef = inject(DestroyRef);
  private _loading = new BehaviorSubject<boolean>(false);
  loading$ = this._loading.asObservable();
  readonly showPassword = signal(false);
  readonly authError = signal<string | null>(null);

  ngOnInit(): void {
    this.formGroup = this.formBuilder.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required]],
    });

    this.formGroup.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.authError()) {
          this.authError.set(null);
        }
      });
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(v => !v);
  }

  handleLogin(): void {
    this.authError.set(null);
    this.formErrorService.clearServerErrors(this.formGroup);
    if (this.formGroup.invalid) {
      this.formGroup.markAllAsTouched();
      this.toast.validationWarning();
      queueMicrotask(() => focusFirstInvalidControl());
      return;
    }

    this._loading.next(true);
    this.authService
      .login(this.formGroup.value)
      .pipe(
        switchMap(() => this.authService.getMe()),
        finalize(() => this._loading.next(false))
      )
      .subscribe({
        next: user => {
          if (user.forcePasswordChange) {
            this.toast.info('Première connexion détectée.', {
              description: 'Veuillez définir un nouveau mot de passe sécurisé.',
            });
            this.router.navigateByUrl('auth/first-connection-password');
          } else if (user.locked) {
            const parsed = this.formErrorService.handleServerErrors(
              new HttpErrorResponse({
                status: 403,
                error: { message: 'Votre compte est verrouillé. Veuillez contacter un administrateur.' },
              }),
              this.formGroup
            );
            this.authError.set(parsed.message);
          } else {
            const roleLabel = this.sessionService.getRoleLabel(user.roles);
            const scopeLabel = this.sessionService.getSectionLabel();
            this.toast.success(
              `Bienvenue ${user.username} — ${roleLabel} (${scopeLabel})`
            );
            this.router.navigateByUrl(this.sessionService.getDefaultLandingRoute());
          }
        },
        error: err => {
          const parsed = this.formErrorService.handleServerErrors(err, this.formGroup);
          this.authError.set(parsed.message);
        },
      });
  }
}
