import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { UiButtonDirective, UiCardComponent, UiFormFieldComponent } from '../../../../shared/ui';
import { AuthHttpService } from '../../services/auth-http.service';

@Component({
  selector: 'app-signup',
  templateUrl: './signup.component.html',
  styleUrls: ['./signup.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    UiCardComponent,
    UiFormFieldComponent,
    UiButtonDirective,
  ],
})
export class SignupComponent implements OnInit {
  formGroup!: FormGroup;
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthHttpService);

  ngOnInit(): void {
    this.formGroup = this.formBuilder.group({
      username: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required]],
      confirmPassword: ['', [Validators.required]],
    });
  }

  handleSignup(): void {
    if (this.formGroup.invalid) {
      return;
    }
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.authService
      .signup(this.formGroup.value)
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: () => {
          this.router.navigateByUrl('/auth/login');
        },
        error: err => {
          this.errorMessage.set(err.message);
        },
      });
  }
}
