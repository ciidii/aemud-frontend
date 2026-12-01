import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router} from '@angular/router';
import {
  LucideCheck,
  LucideChevronRight,
  LucideCircleAlert,
  LucideEye,
  LucideSearch,
  LucideShield,
  LucideShieldLock,
  LucideUser,
} from '@lucide/angular';
import {forkJoin} from 'rxjs';
import {MemberDataResponse} from '../../../../core/models/member-data.model';
import {ResponsePageableApi} from '../../../../core/models/response-pageable-api';
import {SectionScope} from '../../../../core/models/user.model';
import {FormErrorService} from '../../../../core/services/form-error.service';
import {SessionService} from '../../../../core/services/session.service';
import {ToastService} from '../../../../core/services/toast.service';
import {focusFirstInvalidControl, getControlError, hasControlError,} from '../../../../core/utils/form-error.utils';
import {
  UiAvatarComponent,
  UiBadgeComponent,
  UiBreadcrumbItem,
  UiButtonDirective,
  UiCalloutComponent,
  UiChoiceCardComponent,
  UiControlDirective,
  UiPageHeaderComponent,
  UiPageShellComponent,
  UiSectionComponent,
  UiSwitchComponent,
} from '../../../../shared/ui';
import {MemberHttpService} from '../../../member/services/member.http.service';
import {RoleHttpService} from '../../services/role.service';
import {CreateUserRequest, UserResponseDto, UserService} from '../../services/user.service';

@Component({
  selector: 'app-user-add',
  imports: [
    ReactiveFormsModule,
    UiPageShellComponent,
    UiPageHeaderComponent,
    UiSectionComponent,
    UiCalloutComponent,
    UiChoiceCardComponent,
    UiSwitchComponent,
    UiControlDirective,
    UiAvatarComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideSearch,
    LucideChevronRight,
    LucideCheck,
    LucideCircleAlert,
    LucideUser,
    LucideShieldLock,
    LucideShield,
    LucideEye,
  ],
  templateUrl: './user-add.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./user-add.component.scss'],
})
export class UserAddComponent implements OnInit {
  form!: FormGroup;

  readonly isEditMode = signal(false);
  readonly pageTitle = signal('Créer un utilisateur');
  readonly pageSubtitle = signal("Configurez l'accès et les permissions pour un nouveau membre.");
  readonly submitButtonText = signal("Créer l'utilisateur");

  readonly memberResults = signal<MemberDataResponse[]>([]);
  readonly memberSearchEmpty = signal(false);
  readonly selectedMember = signal<MemberDataResponse | null>(null);
  readonly userId = signal<string | null>(null);
  readonly loading = signal(false);
  readonly serverErrorBanner = signal<string | null>(null);

  readonly breadcrumbs = computed<UiBreadcrumbItem[]>(() => [
    { label: 'Administration' },
    { label: 'Utilisateurs', link: '/users' },
    { label: this.isEditMode() ? "Modifier l'utilisateur" : 'Nouvel utilisateur' },
  ]);

  initialUserRoles: string[] = [];
  initialForcePasswordChange = true;
  initialSectionScope: SectionScope = 'MASCULINE';
  readonly roleDefinitions = signal<{ value: string; label: string; description: string }[]>([]);
  canManageSuperAdmin = false;
  canAssignRoles = false;
  canAssignScope = false;
  canManageUserStatus = false;

  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly userService = inject(UserService);
  private readonly roleHttpService = inject(RoleHttpService);
  private readonly memberHttpService = inject(MemberHttpService);
  private readonly toast = inject(ToastService);
  private readonly formErrorService = inject(FormErrorService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly sessionService = inject(SessionService);

  ngOnInit(): void {
    this.canManageSuperAdmin = this.sessionService.isSuperAdmin();
    this.canAssignRoles = this.sessionService.hasPermission('USER_ASSIGN_ROLES');
    this.canAssignScope = this.sessionService.hasPermission('USER_ASSIGN_SCOPE');
    this.canManageUserStatus = this.sessionService.hasPermission('USER_MANAGE');
    this.initializeRoles();
    this.initForm();
    this.checkRoute();
  }

  private initializeRoles(): void {
    const defaultRoles = [
      { value: 'USER', label: 'Utilisateur', description: 'Accès standard aux fonctionnalités de base.' },
      { value: 'OPERATEUR_SAISIE', label: 'Opérateur de saisie', description: 'Enrôlement et saisie des inscriptions / règlements.' },
      { value: 'RESPONSABLE_STRUCTURE', label: 'Responsable de structure', description: 'Gestion des clubs et commissions.' },
      { value: 'SECRETAIRE_GENERAL', label: 'Secrétaire Général', description: 'Gestion des membres et suivi administratif.' },
      { value: 'ADMIN', label: 'Amir / Administrateur', description: 'Supervision administrative, utilisateurs et pilotage.' },
      { value: 'SUPER_ADMIN', label: 'Super Admin (CTIC)', description: 'Accès technique et gouvernance globale.' },
      { value: 'GUEST', label: 'Invité', description: 'Accès limité en lecture seule.' },
    ];
    const labelsByName = new Map(defaultRoles.map(r => [r.value, r]));
    const filterVisible = <T extends { value: string }>(list: T[]) =>
      this.canManageSuperAdmin ? list : list.filter(role => role.value !== 'SUPER_ADMIN');

    this.roleDefinitions.set(filterVisible(defaultRoles));

    this.roleHttpService
      .getRoles()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: resp => {
          const dynamicRoles = (resp.data ?? []).map(role => {
            const preset = labelsByName.get(role.name);
            return {
              value: role.name,
              label: preset?.label ?? role.name,
              description: role.description || preset?.description || 'Rôle personnalisé',
            };
          });
          if (dynamicRoles.length > 0) {
            this.roleDefinitions.set(filterVisible(dynamicRoles));
          }
        },
        error: () => {
          /* Fallback sur les rôles standards déjà chargés */
        },
      });
  }

  private initForm(): void {
    this.form = this.fb.group({
      memberId: [null, Validators.required],
      roles: [[], Validators.required],
      memberSearch: [''],
      forcePasswordChange: [true],
      sectionScope: ['MASCULINE' as SectionScope],
    });

    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.serverErrorBanner.set(null);
      });

    this.form.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  private checkRoute(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.userId.set(id);

    if (id) {
      this.isEditMode.set(true);
      this.pageTitle.set("Modifier l'utilisateur");
      this.pageSubtitle.set("Mettez à jour les rôles et les paramètres de l'utilisateur.");
      this.submitButtonText.set('Enregistrer les modifications');
      this.loadUser(id);
    }
  }

  private loadUser(id: string): void {
    this.loading.set(true);
    this.userService.getUserById(id).subscribe({
      next: resp => {
        this.initialUserRoles = resp.data.roles;
        this.initialForcePasswordChange = resp.data.forcePasswordChange;
        this.initialSectionScope = resp.data.sectionScope ?? 'MASCULINE';

        this.patchForm(resp.data);
        if (resp.data.memberId) {
          this.loadMemberInfo(resp.data.memberId);
        }
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.toast.fromApiError(err, "Erreur lors du chargement des informations de l'utilisateur.");
        this.router.navigate(['/users']);
      },
    });
  }

  private loadMemberInfo(memberId: string): void {
    this.memberHttpService
      .searchMember({ id: memberId, page: 1, rpp: 1 } as never)
      .subscribe((res: ResponsePageableApi<MemberDataResponse[]>) => {
        if (res.items && res.items.length > 0) {
          const member = res.items[0];
          this.selectedMember.set(member);
          this.form.get('memberSearch')?.setValue(
            `${member.personalInfo.firstname} ${member.personalInfo.name}`,
            { emitEvent: false }
          );
        }
      });
  }

  private patchForm(user: UserResponseDto): void {
    this.form.patchValue({
      memberId: user.memberId,
      roles: user.roles,
      forcePasswordChange: user.forcePasswordChange,
      sectionScope: user.sectionScope ?? 'MASCULINE',
    });
    if (this.isEditMode()) {
      this.form.get('memberSearch')?.disable();
      this.form.get('memberId')?.clearValidators();
      this.form.get('memberId')?.updateValueAndValidity();
    }
  }

  onSearchMember(): void {
    if (this.isEditMode()) return;
    const keyword = (this.form.get('memberSearch')?.value || '').trim();
    if (!keyword) {
      this.memberResults.set([]);
      this.memberSearchEmpty.set(false);
      return;
    }

    this.memberHttpService
      .searchMember({ page: 1, rpp: 10, keyword } as never)
      .subscribe({
        next: (res: ResponsePageableApi<MemberDataResponse[]>) => {
          const items = res.items || [];
          this.memberResults.set(items);
          this.memberSearchEmpty.set(keyword.length >= 2 && items.length === 0);
        },
        error: (err: unknown) => {
          this.memberResults.set([]);
          this.toast.fromApiError(err, 'Erreur lors de la recherche de membre.');
        },
      });
  }

  selectMember(member: MemberDataResponse): void {
    this.selectedMember.set(member);
    this.memberSearchEmpty.set(false);
    const defaultScope: SectionScope =
      member.section ||
      ((member.personalInfo?.gender || '').toUpperCase().startsWith('F') ? 'FEMININE' : 'MASCULINE');
    this.form.patchValue({
      memberId: member.id,
      memberSearch: `${member.personalInfo.firstname} ${member.personalInfo.name} (${member.contactInfo.email})`,
      sectionScope: this.form.get('sectionScope')?.value === 'GLOBAL' && this.canManageSuperAdmin
        ? 'GLOBAL'
        : defaultScope,
    });
    this.form.get('memberId')?.markAsDirty();
    this.form.get('memberId')?.markAsTouched();
    this.memberResults.set([]);
  }

  clearSelectedMember(): void {
    this.selectedMember.set(null);
    this.memberSearchEmpty.set(false);
    this.form.patchValue({ memberId: null, memberSearch: '' });
  }

  toggleRoleCard(role: string): void {
    const rolesCtrl = this.form.get('roles');
    const currentRoles: string[] = rolesCtrl?.value || [];
    if (currentRoles.includes(role)) {
      rolesCtrl?.setValue(currentRoles.filter(r => r !== role));
    } else {
      rolesCtrl?.setValue([...currentRoles, role]);
    }
    rolesCtrl?.markAsDirty();
    rolesCtrl?.markAsTouched();
  }

  isRoleSelected(role: string): boolean {
    const currentRoles: string[] = this.form.get('roles')?.value || [];
    return currentRoles.includes(role);
  }

  getMemberError(): string | null {
    const ctrl = this.form?.get('memberId');
    if (!hasControlError(ctrl)) return null;
    if (ctrl?.hasError('required')) {
      return 'Veuillez sélectionner un membre dans la liste.';
    }
    return getControlError(ctrl, { label: 'Membre' });
  }

  getRolesError(): string | null {
    const ctrl = this.form?.get('roles');
    if (!hasControlError(ctrl)) return null;
    if (ctrl?.hasError('required')) {
      return 'Sélectionnez au moins un rôle.';
    }
    return getControlError(ctrl, { label: 'Rôles' });
  }

  onSubmit(): void {
    this.formErrorService.clearServerErrors(this.form);
    this.serverErrorBanner.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.cdr.markForCheck();
      this.toast.validationWarning('Veuillez sélectionner un membre et au moins un rôle.');
      queueMicrotask(() => focusFirstInvalidControl());
      return;
    }

    this.loading.set(true);
    const id = this.userId();

    if (this.isEditMode() && id) {
      const observables = [];
      const newRoles = this.form.value.roles;
      const newForcePasswordChange = this.form.value.forcePasswordChange;
      const newSectionScope = this.form.value.sectionScope as SectionScope;

      if (this.canAssignRoles && JSON.stringify([...newRoles].sort()) !== JSON.stringify([...this.initialUserRoles].sort())) {
        observables.push(this.userService.updateRoles(id, newRoles));
      }

      if (this.canManageUserStatus && newForcePasswordChange !== this.initialForcePasswordChange) {
        observables.push(this.userService.forcePasswordChange(id, newForcePasswordChange));
      }

      if (this.canAssignScope && newSectionScope && newSectionScope !== this.initialSectionScope) {
        observables.push(this.userService.updateSectionScope(id, newSectionScope));
      }

      if (observables.length === 0) {
        this.loading.set(false);
        this.toast.info('Aucune modification détectée.');
        this.router.navigate(['/users', 'details', id]);
        return;
      }

      forkJoin(observables).subscribe({
        next: () => {
          this.loading.set(false);
          this.toast.success('Utilisateur mis à jour avec succès.');
          this.router.navigate(['/users', 'details', id]);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          const parsed = this.formErrorService.handleServerErrors(err, this.form, {
            fallbackMessage: "Erreur lors de la mise à jour de l'utilisateur.",
          });
          this.serverErrorBanner.set(parsed.message);
          this.cdr.markForCheck();
        },
      });
    } else {
      const payload: CreateUserRequest = {
        memberId: this.form.value.memberId,
        roles: this.form.value.roles,
        forcePasswordChange: this.form.value.forcePasswordChange,
        sectionScope: this.form.value.sectionScope,
      };

      this.userService.createUser(payload).subscribe({
        next: () => {
          this.loading.set(false);
          this.toast.success('Utilisateur créé avec succès.');
          this.router.navigate(['/users']);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          const parsed = this.formErrorService.handleServerErrors(err, this.form, {
            fallbackMessage: "Erreur lors de la création de l'utilisateur.",
          });
          this.serverErrorBanner.set(parsed.message);
          this.cdr.markForCheck();
        },
      });
    }
  }

  onCancel(): void {
    const id = this.userId();
    if (this.isEditMode() && id) {
      this.router.navigate(['/users', 'details', id]);
    } else {
      this.router.navigate(['/users']);
    }
  }
}
