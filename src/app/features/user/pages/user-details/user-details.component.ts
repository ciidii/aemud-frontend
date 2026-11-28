import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideCheck,
  LucideCpu,
  LucideExternalLink,
  LucideEye,
  LucideKeyRound,
  LucideLock,
  LucideLockOpen,
  LucidePencil,
  LucideShield,
  LucideShieldCheck,
  LucideShieldLock,
  LucideTrash,
  LucideUser,
  LucideUserCheck,
} from '@lucide/angular';
import { UAParser } from 'ua-parser-js';
import { UserModel } from '../../../../core/models/user.model';
import { SessionService } from '../../../../core/services/session.service';
import { ToastService } from '../../../../core/services/toast.service';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiDialogShellComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiListComponent,
  UiListRowComponent,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSkeletonComponent,
  UiTabComponent,
  UiTabIconDirective,
  UiTabsComponent,
} from '../../../../shared/ui';
import { UserResponseDto, UserService } from '../../services/user.service';

@Component({
  selector: 'app-user-details',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiTabsComponent,
    UiTabComponent,
    UiTabIconDirective,
    UiSectionComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiListComponent,
    UiListRowComponent,
    UiCalloutComponent,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiSkeletonComponent,
    UiErrorStateComponent,
    UiDialogShellComponent,
    UiFormFieldComponent,
    LucideArrowLeft,
    LucideLock,
    LucideLockOpen,
    LucideKeyRound,
    LucideTrash,
    LucideUserCheck,
    LucideExternalLink,
    LucideShieldCheck,
    LucidePencil,
    LucideCpu,
    LucideUser,
    LucideShieldLock,
    LucideShield,
    LucideEye,
    LucideCheck,
  ],
  templateUrl: './user-details.component.html',
  styleUrls: ['./user-details.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DatePipe],
})
export class UserDetailsComponent implements OnInit {
  readonly user = signal<UserResponseDto | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly showPasswordModal = signal(false);
  readonly showDeleteModal = signal(false);
  readonly passwordLoading = signal(false);
  readonly isDeleting = signal(false);
  readonly isSuperAdmin = signal(false);
  readonly activeTab = signal<string>('compte');

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Tableau de bord', link: '/members/dashboard' },
    { label: 'Utilisateurs', link: '/users' },
    { label: this.user()?.username ?? 'Détails' },
  ]);

  passwordForm!: FormGroup;
  currentUser: UserModel | null = null;
  private userIdParam: string | null = null;

  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly sessionService = inject(SessionService);
  private readonly datePipe = inject(DatePipe);

  constructor() {
    this.initPasswordForm();
    this.currentUser = this.sessionService.getCurrentUser();
    this.isSuperAdmin.set(this.sessionService.isSuperAdmin());
  }

  ngOnInit(): void {
    this.userIdParam = this.route.snapshot.paramMap.get('id');
    if (this.userIdParam) {
      this.loadUser(this.userIdParam);
    } else {
      this.error.set('Identifiant utilisateur manquant.');
    }
  }

  loadUser(id: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.userService.getUserById(id).subscribe({
      next: response => {
        this.user.set(response.data);
        this.loading.set(false);
      },
      error: err => {
        console.error(err);
        this.error.set("Impossible de charger les détails de l'utilisateur.");
        this.loading.set(false);
      },
    });
  }

  retryLoad(): void {
    if (this.userIdParam) {
      this.loadUser(this.userIdParam);
    }
  }

  toggleLock(): void {
    const u = this.user();
    if (!u) return;

    const action$ = u.locked
      ? this.userService.unlockUser(u.id)
      : this.userService.lockUser(u.id);

    action$.subscribe({
      next: () => {
        this.toast.success(u.locked ? 'Utilisateur déverrouillé.' : 'Utilisateur verrouillé.');
        this.loadUser(u.id);
      },
      error: () => {
        this.toast.error('Erreur lors de la mise à jour du statut.');
      },
    });
  }

  canLockOrUnlockOrChangePassword(): boolean {
    const u = this.user();
    if (!this.currentUser || !u) {
      return false;
    }
    if (u.id === this.currentUser.id) {
      return false;
    }

    if (u.roles.includes('SUPER_ADMIN')) {
      return false;
    }

    if (this.sessionService.isSuperAdmin()) {
      return true;
    }

    const targetIsAdmin = u.roles.includes('ADMIN');
    const currentUserIsAdminOnly = this.sessionService.isAdmin() && !this.sessionService.isSuperAdmin();
    if (targetIsAdmin && currentUserIsAdminOnly) {
      return false;
    }

    return true;
  }

  canChangePassword(): boolean {
    const u = this.user();
    return !!this.currentUser && !!u && u.id === this.currentUser.id;
  }

  initPasswordForm(): void {
    this.passwordForm = this.fb.group(
      {
        oldPassword: ['', [Validators.required, Validators.minLength(6)]],
        password: ['', [Validators.required, Validators.minLength(6)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: this.passwordMatchValidator }
    );
  }

  passwordMatchValidator(g: FormGroup) {
    return g.get('password')?.value === g.get('confirmPassword')?.value ? null : { mismatch: true };
  }

  openPasswordModal(): void {
    this.passwordForm.reset();
    this.showPasswordModal.set(true);
  }

  closePasswordModal(): void {
    this.showPasswordModal.set(false);
  }

  submitPasswordChange(): void {
    const u = this.user();
    if (this.passwordForm.invalid || !u) return;

    this.passwordLoading.set(true);
    const changedPassword = {
      password: this.passwordForm.get('password')?.value,
      confirmPassword: this.passwordForm.get('confirmPassword')?.value,
      oldPassword: this.passwordForm.get('oldPassword')?.value,
    };

    this.userService.changePassword(u.id, changedPassword).subscribe({
      next: () => {
        this.passwordLoading.set(false);
        this.closePasswordModal();
        this.toast.success('Mot de passe mis à jour avec succès.');
      },
      error: err => {
        this.passwordLoading.set(false);
        console.error(err);
        this.toast.error('Erreur lors du changement de mot de passe.');
      },
    });
  }

  openDeleteModal(): void {
    this.showDeleteModal.set(true);
  }

  closeDeleteModal(): void {
    this.showDeleteModal.set(false);
  }

  confirmDelete(): void {
    const u = this.user();
    if (!u) return;

    this.isDeleting.set(true);
    this.userService.deleteUser(u.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.toast.success('Utilisateur supprimé avec succès.');
        this.closeDeleteModal();
        this.router.navigate(['/users']);
      },
      error: err => {
        this.isDeleting.set(false);
        console.error(err);
        this.toast.error("Erreur lors de la suppression de l'utilisateur.");
        this.closeDeleteModal();
      },
    });
  }

  formatLoginTime(loginTimeArray: number[] | undefined): string {
    if (!loginTimeArray || loginTimeArray.length < 5) {
      return '--';
    }
    const year = loginTimeArray[0];
    const month = loginTimeArray[1] - 1;
    const day = loginTimeArray[2];
    const hour = loginTimeArray[3];
    const minute = loginTimeArray[4];
    const second = loginTimeArray[5] || 0;

    const date = new Date(year, month, day, hour, minute, second);
    return this.datePipe.transform(date, 'dd/MM/yyyy HH:mm:ss') || '--';
  }

  simplifyUserAgent(uaString: string | undefined): string {
    if (!uaString) {
      return '--';
    }

    const parser = new UAParser(uaString);
    const result = parser.getResult();

    let browserInfo = 'Unknown Browser';
    if (result.browser.name) {
      browserInfo = `${result.browser.name}`;
      if (result.browser.version) {
        browserInfo += ` ${result.browser.version}`;
      }
    }

    let osInfo = 'Unknown OS';
    if (result.os.name) {
      osInfo = `${result.os.name}`;
      if (result.os.version) {
        osInfo += ` ${result.os.version}`;
      }
    }

    if (browserInfo === 'Unknown Browser' && osInfo === 'Unknown OS') {
      return uaString;
    } else if (browserInfo === 'Unknown Browser') {
      return osInfo;
    } else if (osInfo === 'Unknown OS') {
      return browserInfo;
    }
    return `${browserInfo} on ${osInfo}`;
  }

  getRoleLabel(role: string): string {
    const roles: Record<string, string> = {
      USER: 'Utilisateur',
      SECRETAIRE_GENERAL: 'Secrétaire Général',
      ADMIN: 'Amir / Administrateur',
      SUPER_ADMIN: 'Super Admin',
      GUEST: 'Invité',
    };
    return roles[role] || role;
  }

  getRoleDescription(role: string): string {
    const descs: Record<string, string> = {
      USER: 'Accès standard',
      SECRETAIRE_GENERAL: 'Gestion des membres et inscriptions',
      ADMIN: 'Supervision et gestion administrative',
      SUPER_ADMIN: 'Accès total système et gouvernance globale',
      GUEST: 'Lecture seule',
    };
    return descs[role] || '';
  }

  redirectToMemberDetail(memberId: string): void {
    this.router.navigateByUrl(`members/details/${memberId}`);
  }

  onRoleModify(userId: string): void {
    this.router.navigateByUrl(`users/add/${userId}`);
  }
}
