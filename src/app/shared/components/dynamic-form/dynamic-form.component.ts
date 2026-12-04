import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import {
  AsyncValidatorFn,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  LucideArrowLeft,
  LucideArrowRight,
  LucideBriefcase,
  LucideCheckCircle2,
  LucideGraduationCap,
  LucidePencil,
  LucideRotateCcw,
  LucideSave,
} from '@lucide/angular';
import {Subscription} from 'rxjs';
import {debounceTime, filter, take} from 'rxjs/operators';
import {FormFieldDefinition, FormGroupDefinition, FormSchema} from '../../../core/models/form-schema.model';
import {AemudSection} from '../../../core/models/user.model';
import {MemberContactValidationService} from '../../../core/services/member-contact-validation.service';
import {FormErrorService} from '../../../core/services/form-error.service';
import {SessionService} from '../../../core/services/session.service';
import {ToastService} from '../../../core/services/toast.service';
import {focusFirstInvalidControl, ParsedApiError} from '../../../core/utils/form-error.utils';
import {normalizePhoneToE164, phoneValidator} from '../../../core/utils/phone.utils';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiChoiceCardComponent,
  UiDescriptionItemComponent,
  UiDescriptionListComponent,
  UiSectionComponent,
  UiStepperComponent,
  UiStepperStep,
} from '../../ui';
import {DynamicFieldComponent} from './dynamic-field/dynamic-field.component';

export interface WizardStep {
  id: string;
  title: string;
  description: string;
  isReview: boolean;
  groups: FormGroupDefinition[];
}

@Component({
  selector: 'app-dynamic-form',
  imports: [
    ReactiveFormsModule,
    DynamicFieldComponent,
    UiStepperComponent,
    UiSectionComponent,
    UiChoiceCardComponent,
    UiDescriptionListComponent,
    UiDescriptionItemComponent,
    UiBadgeComponent,
    UiButtonDirective,
    LucideArrowLeft,
    LucideArrowRight,
    LucideCheckCircle2,
    LucideGraduationCap,
    LucideBriefcase,
    LucidePencil,
    LucideSave,
    LucideRotateCcw,
  ],
  templateUrl: './dynamic-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./dynamic-form.component.scss'],
})
export class DynamicFormComponent implements OnInit, OnChanges, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly contactValidationService = inject(MemberContactValidationService);
  private readonly sessionService = inject(SessionService);
  private readonly toastService = inject(ToastService);
  private readonly formErrorService = inject(FormErrorService);

  @Input() schema!: FormSchema;
  @Input() initialValues?: Record<string, unknown>;
  @Input() excludeMemberId?: string;
  @Input() draftStorageKey?: string;
  @Input() submitButtonText = 'Enregistrer';
  @Input() isSubmitting = false;
  @Input() isStepper = true;
  @Input() showReviewStep = true;
  @Input() stickyFooter = true;

  @Output() formSubmit = new EventEmitter<Record<string, unknown>>();
  @ViewChild('stepperTop') stepperTopRef?: ElementRef<HTMLElement>;

  form!: FormGroup;
  currentStepIndex = 0;
  draftSavedAt: string | null = null;
  private valueChangeSubscriptions: Subscription[] = [];
  private pendingNavSub?: Subscription;

  private static readonly STEP_IDENTITY_CODES = new Set(['PERSONAL_INFO', 'CONTACT_INFO']);
  private static readonly STEP_PROFILE_CODES = new Set(['PIVOT_STATUS', 'ACADEMIC_INFO', 'ALUMNI_PROFILE']);

  ngOnInit(): void {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (
      (changes['schema'] && !changes['schema'].firstChange) ||
      (changes['initialValues'] && !changes['initialValues'].firstChange)
    ) {
      this.buildForm();
    } else if (changes['excludeMemberId'] && !changes['excludeMemberId'].firstChange && this.form) {
      this.form.get('email')?.updateValueAndValidity({ onlySelf: true });
      this.form.get('numberPhone')?.updateValueAndValidity({ onlySelf: true });
      this.form.get('phoneNumber')?.updateValueAndValidity({ onlySelf: true });
    }
  }

  ngOnDestroy(): void {
    this.pendingNavSub?.unsubscribe();
    this.valueChangeSubscriptions.forEach(sub => sub.unsubscribe());
  }

  get visibleGroups(): FormGroupDefinition[] {
    if (!this.schema?.groups) return [];
    return this.schema.groups
      .filter(g => this.isGroupVisible(g) && (g.fields?.length ?? 0) > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  get wizardSteps(): WizardStep[] {
    const groups = this.visibleGroups;
    if (groups.length === 0) return [];

    if (!this.isStepper) {
      return [
        {
          id: 'step-all',
          title: 'Fiche Membre',
          description: '',
          isReview: false,
          groups,
        },
      ];
    }

    const identityGroups: FormGroupDefinition[] = [];
    const profileGroups: FormGroupDefinition[] = [];
    const associationGroups: FormGroupDefinition[] = [];

    for (const group of groups) {
      const code = (group.code || '').toUpperCase();
      if (DynamicFormComponent.STEP_IDENTITY_CODES.has(code)) {
        identityGroups.push(group);
      } else if (
        DynamicFormComponent.STEP_PROFILE_CODES.has(code) ||
        group.visibilityCondition?.dependsOn === 'isStudent'
      ) {
        profileGroups.push(group);
      } else {
        associationGroups.push(group);
      }
    }

    const steps: WizardStep[] = [];

    if (identityGroups.length > 0) {
      steps.push({
        id: 'step-identity',
        title: 'Identité & Coordonnées',
        description: 'État civil, téléphones et adresses',
        isReview: false,
        groups: identityGroups,
      });
    }

    if (profileGroups.length > 0) {
      steps.push({
        id: 'step-profile',
        title: 'Profil & Parcours',
        description: 'Statut étudiant ou Alumni',
        isReview: false,
        groups: profileGroups,
      });
    }

    if (associationGroups.length > 0) {
      steps.push({
        id: 'step-associations',
        title: 'Vie Associative',
        description: 'Engagements et compléments',
        isReview: false,
        groups: associationGroups,
      });
    }

    if (this.showReviewStep && steps.length > 0) {
      steps.push({
        id: 'step-review',
        title: 'Récapitulatif',
        description: 'Vérification finale',
        isReview: true,
        groups: [],
      });
    }

    return steps;
  }

  get stepperItems(): UiStepperStep[] {
    return this.wizardSteps.map((step, idx) => ({
      id: step.id,
      label: step.title,
      description: step.description,
      hasError: !step.isReview && idx < this.currentStepIndex && !this.isStepValid(idx),
    }));
  }

  get formSteps(): WizardStep[] {
    return this.wizardSteps.filter(step => !step.isReview);
  }

  get currentStep(): WizardStep | undefined {
    return this.wizardSteps[this.currentStepIndex];
  }

  get isLastStep(): boolean {
    const steps = this.wizardSteps;
    return steps.length > 0 && this.currentStepIndex === steps.length - 1;
  }

  private buildForm(): void {
    if (!this.schema?.groups) return;

    this.pendingNavSub?.unsubscribe();
    this.valueChangeSubscriptions.forEach(sub => sub.unsubscribe());
    this.valueChangeSubscriptions = [];

    const groupControls: Record<string, FormControl> = {};

    this.schema.groups.forEach(group => {
      group.fields.forEach(field => {
        const initialVal = this.getInitialValue(field);
        const validators = this.buildValidators(field);
        const asyncValidators = this.buildAsyncValidators(field);
        groupControls[field.key] = new FormControl(initialVal, validators, asyncValidators);
      });
    });

    this.form = this.fb.group(groupControls);
    const restoredStep = this.restoreDraftIfAvailable();
    this.applySectionGenderConstraints();

    this.valueChangeSubscriptions.push(
      this.form.statusChanges.subscribe(() => {
        this.cdr.markForCheck();
      })
    );

    if (this.draftStorageKey && !this.initialValues) {
      this.valueChangeSubscriptions.push(
        this.form.valueChanges.pipe(debounceTime(450)).subscribe(() => {
          this.persistDraft();
        })
      );
    }

    this.setupConditionalVisibilityListeners();
    this.setupGenderCommissionSync();
    this.updateConditionalValidators();

    if (restoredStep !== null && restoredStep >= 0 && restoredStep < this.wizardSteps.length) {
      this.currentStepIndex = restoredStep;
    } else if (this.currentStepIndex >= this.wizardSteps.length) {
      this.currentStepIndex = Math.max(0, this.wizardSteps.length - 1);
    }
    this.cdr.markForCheck();
  }

  public clearDraft(resetFormValues = false): void {
    if (this.draftStorageKey) {
      try {
        localStorage.removeItem(this.draftStorageKey);
      } catch {
        // ignore storage access issues
      }
    }
    this.draftSavedAt = null;
    if (resetFormValues) {
      this.currentStepIndex = 0;
      this.buildForm();
      this.toastService.info('Brouillon réinitialisé.');
    } else {
      this.cdr.markForCheck();
    }
  }

  private restoreDraftIfAvailable(): number | null {
    if (!this.draftStorageKey || this.initialValues || !this.form) {
      this.draftSavedAt = null;
      return null;
    }

    try {
      const raw = localStorage.getItem(this.draftStorageKey);
      if (!raw) {
        this.draftSavedAt = null;
        return null;
      }
      const parsed = JSON.parse(raw) as {
        values?: Record<string, unknown>;
        stepIndex?: number;
        savedAt?: string;
      };
      if (!parsed?.values || typeof parsed.values !== 'object') {
        return null;
      }

      const patch: Record<string, unknown> = {};
      Object.keys(parsed.values).forEach(key => {
        if (this.form.contains(key) && parsed.values![key] !== undefined) {
          patch[key] = parsed.values![key];
        }
      });

      if (Object.keys(patch).length > 0) {
        this.form.patchValue(patch, {emitEvent: false});
        this.draftSavedAt = parsed.savedAt ?? 'enregistré';
        return typeof parsed.stepIndex === 'number' ? parsed.stepIndex : null;
      }
    } catch {
      this.draftSavedAt = null;
    }
    return null;
  }

  private persistDraft(): void {
    if (!this.draftStorageKey || this.initialValues || !this.form) return;

    const rawValues = this.form.getRawValue() as Record<string, unknown>;
    const hasMeaningfulInput = Object.entries(rawValues).some(([key, val]) => {
      if (key === 'isStudent' || key === 'gender') return false;
      if (Array.isArray(val)) return val.length > 0;
      if (typeof val === 'boolean') return val;
      return val !== null && val !== undefined && String(val).trim() !== '';
    });

    if (!hasMeaningfulInput) {
      this.clearDraft(false);
      return;
    }

    const now = new Date();
    const savedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    try {
      localStorage.setItem(
        this.draftStorageKey,
        JSON.stringify({
          values: rawValues,
          stepIndex: this.currentStepIndex,
          savedAt,
        })
      );
      this.draftSavedAt = savedAt;
      this.cdr.markForCheck();
    } catch {
      // ignore storage quota exceeded
    }
  }

  private getInitialValue(field: FormFieldDefinition): unknown {
    if (this.initialValues && this.initialValues[field.key] !== undefined) {
      return this.initialValues[field.key];
    }
    if (field.defaultValue !== undefined && field.defaultValue !== null) {
      return field.defaultValue;
    }
    if (field.type === 'BOOLEAN') return false;
    if (field.type === 'MULTI_SELECT') return [];
    return '';
  }

  private isFieldMandatory(field: FormFieldDefinition): boolean {
    return field.isRequired ?? field.required ?? false;
  }

  private isGroupActive(group: FormGroupDefinition): boolean {
    return group.isActive ?? group.active ?? true;
  }

  private buildValidators(field: FormFieldDefinition): ValidatorFn[] {
    const validators: ValidatorFn[] = [];

    if (this.isFieldMandatory(field) && field.type !== 'BOOLEAN') {
      validators.push(Validators.required);
    }
    if (field.key === 'email') {
      validators.push(Validators.email);
    }
    if (field.key === 'numberPhone' || field.key === 'phoneNumber') {
      validators.push(phoneValidator());
    }
    if (field.validation) {
      if (field.validation.minLength != null && field.validation.minLength > 0) {
        validators.push(Validators.minLength(field.validation.minLength));
      }
      if (field.validation.maxLength != null && field.validation.maxLength > 0) {
        validators.push(Validators.maxLength(field.validation.maxLength));
      }
      if (field.validation.min != null) {
        validators.push(Validators.min(field.validation.min));
      }
      if (field.validation.max != null) {
        validators.push(Validators.max(field.validation.max));
      }
      if (field.validation.pattern?.trim()) {
        validators.push(Validators.pattern(field.validation.pattern));
      }
    }

    return validators;
  }

  private buildAsyncValidators(field: FormFieldDefinition): AsyncValidatorFn[] {
    if (field.key === 'email') {
      return [this.contactValidationService.emailAvailabilityValidator(() => this.excludeMemberId)];
    }
    if (field.key === 'numberPhone' || field.key === 'phoneNumber') {
      return [this.contactValidationService.phoneAvailabilityValidator(() => this.excludeMemberId)];
    }
    return [];
  }

  private setupConditionalVisibilityListeners(): void {
    const observedKeys = new Set<string>();
    this.schema.groups.forEach(group => {
      if (group.visibilityCondition?.dependsOn) {
        observedKeys.add(group.visibilityCondition.dependsOn);
      }
    });

    observedKeys.forEach(key => {
      const control = this.form.get(key);
      if (control) {
        const sub = control.valueChanges.subscribe(() => {
          this.updateConditionalValidators();
          if (this.currentStepIndex >= this.wizardSteps.length) {
            this.currentStepIndex = Math.max(0, this.wizardSteps.length - 1);
          }
          this.cdr.markForCheck();
        });
        this.valueChangeSubscriptions.push(sub);
      }
    });
  }

  private updateConditionalValidators(): void {
    if (!this.schema || !this.form) return;

    this.schema.groups.forEach(group => {
      const isVisible = this.isGroupVisible(group);
      group.fields.forEach(field => {
        const control = this.form.get(field.key);
        if (!control) return;

        if (isVisible) {
          control.setValidators(this.buildValidators(field));
        } else {
          control.clearValidators();
        }
        control.updateValueAndValidity({ emitEvent: false });
      });
    });
  }

  isGroupVisible(group: FormGroupDefinition): boolean {
    if (!this.isGroupActive(group)) return false;
    if (!group.visibilityCondition) return true;

    const dependentControl = this.form?.get(group.visibilityCondition.dependsOn);
    if (!dependentControl) return true;

    return dependentControl.value === group.visibilityCondition.equals;
  }

  isPivotGroup(group: FormGroupDefinition): boolean {
    return (
      (group.code || '').toUpperCase() === 'PIVOT_STATUS' ||
      (group.fields?.length === 1 && group.fields[0].key === 'isStudent')
    );
  }

  isStudentSelected(): boolean {
    return Boolean(this.form?.get('isStudent')?.value);
  }

  setStudentProfile(isStudent: boolean): void {
    const control = this.form?.get('isStudent');
    if (!control) return;
    control.setValue(isStudent);
    control.markAsDirty();
    control.markAsTouched();
  }

  get isCurrentStepPending(): boolean {
    const step = this.currentStep;
    return step ? this.isStepPending(step) : false;
  }

  private isStepPending(step: WizardStep): boolean {
    if (!step || !this.form || step.isReview) return false;
    return step.groups.some(group => group.fields.some(field => Boolean(this.form.get(field.key)?.pending)));
  }

  isStepValid(stepIndex: number): boolean {
    const step = this.wizardSteps[stepIndex];
    if (!step || !this.form || step.isReview) return true;

    return step.groups.every(group =>
      group.fields.every(field => {
        const ctrl = this.form.get(field.key);
        return !ctrl || (ctrl.valid && !ctrl.pending);
      })
    );
  }

  goToStep(targetIndex: number): void {
    const steps = this.wizardSteps;
    if (targetIndex < 0 || targetIndex >= steps.length) return;
    this.pendingNavSub?.unsubscribe();

    if (targetIndex <= this.currentStepIndex) {
      this.currentStepIndex = targetIndex;
      this.scrollToTop();
      return;
    }

    for (let idx = this.currentStepIndex; idx < targetIndex; idx++) {
      const stepToValidate = steps[idx];
      if (!this.validateStep(stepToValidate)) {
        this.currentStepIndex = idx;
        this.scrollToTop();
        return;
      }
      if (this.isStepPending(stepToValidate)) {
        this.currentStepIndex = idx;
        this.pendingNavSub = this.form.statusChanges
          .pipe(
            filter(() => !this.isStepPending(stepToValidate)),
            take(1)
          )
          .subscribe(() => {
            this.cdr.markForCheck();
            if (this.validateStep(stepToValidate)) {
              this.goToStep(targetIndex);
            }
          });
        return;
      }
    }

    this.currentStepIndex = targetIndex;
    this.scrollToTop();
  }

  nextStep(): void {
    const step = this.currentStep;
    if (!step) return;
    this.pendingNavSub?.unsubscribe();

    if (!this.validateStep(step)) {
      return;
    }

    if (this.isStepPending(step)) {
      this.pendingNavSub = this.form.statusChanges
        .pipe(
          filter(() => !this.isStepPending(step)),
          take(1)
        )
        .subscribe(() => {
          this.cdr.markForCheck();
          if (this.validateStep(step) && this.currentStepIndex < this.wizardSteps.length - 1) {
            this.currentStepIndex++;
            this.scrollToTop();
          }
        });
      return;
    }

    if (this.currentStepIndex < this.wizardSteps.length - 1) {
      this.currentStepIndex++;
      this.scrollToTop();
    }
  }

  previousStep(): void {
    if (this.currentStepIndex > 0) {
      this.currentStepIndex--;
      this.scrollToTop();
    }
  }

  private validateStep(step: WizardStep, notify = true): boolean {
    if (!step || !this.form || step.isReview) return true;

    let hasErrors = false;
    step.groups.forEach(group => {
      group.fields.forEach(field => {
        const control = this.form.get(field.key);
        if (control) {
          control.markAsTouched();
          control.markAsDirty();
          if (control.invalid) {
            hasErrors = true;
          }
        }
      });
    });

    if (hasErrors) {
      this.cdr.markForCheck();
      if (notify) {
        this.toastService.validationWarning(
          'Veuillez remplir les champs obligatoires de cette étape avant de continuer.'
        );
        queueMicrotask(() => focusFirstInvalidControl(this.stepperTopRef?.nativeElement));
      }
    }

    return !hasErrors;
  }

  getReviewFullName(): string {
    const first = String(this.form?.get('firstname')?.value || '').trim();
    const last = String(this.form?.get('name')?.value || '').trim();
    return `${first} ${last}`.trim() || 'Nouveau membre';
  }

  getReviewHighlightMeta(): { label: string; value: string }[] {
    const isStudent = this.isStudentSelected();
    const items: { label: string; value: string }[] = [
      { label: 'Profil', value: isStudent ? 'Étudiant actif' : 'Alumni / Diplômé' },
      { label: 'Email', value: String(this.form?.get('email')?.value || 'Non renseigné') },
      { label: 'Téléphone', value: String(this.form?.get('numberPhone')?.value || 'Non renseigné') },
    ];

    if (isStudent) {
      const bourseField = this.findFieldByKey('bourseId');
      items.push({
        label: 'Bourse',
        value: bourseField ? this.getReviewScalarValue(bourseField) || 'Non renseignée' : 'Non renseignée',
      });
    } else {
      items.push({
        label: 'Profession',
        value: String(this.form?.get('currentProfession')?.value || 'Non renseignée'),
      });
    }

    return items;
  }

  getReviewGroupsForStep(step: WizardStep): FormGroupDefinition[] {
    return step.groups.filter(g => !this.isPivotGroup(g));
  }

  getReviewMultiValues(field: FormFieldDefinition): string[] {
    const raw = this.form?.get(field.key)?.value;
    if (!Array.isArray(raw) || raw.length === 0) return [];
    return raw.map(val => this.resolveOptionLabel(field, String(val)));
  }

  getReviewScalarValue(field: FormFieldDefinition): string | null {
    const raw = this.form?.get(field.key)?.value;
    if (raw === null || raw === undefined || raw === '') {
      return null;
    }

    if (field.type === 'BOOLEAN') {
      if (field.key === 'isStudent') {
        return raw ? 'Étudiant actif' : 'Alumni / Diplômé';
      }
      return raw ? 'Oui' : 'Non';
    }

    if (field.type === 'DATE' && typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      const [y, m, d] = raw.split('-');
      return `${d}/${m}/${y}`;
    }

    if (field.type === 'SELECT' || field.type === 'RADIO') {
      return this.resolveOptionLabel(field, String(raw));
    }

    return String(raw).trim() || null;
  }

  private findFieldByKey(key: string): FormFieldDefinition | undefined {
    for (const g of this.visibleGroups) {
      const found = g.fields?.find(f => f.key === key);
      if (found) return found;
    }
    return undefined;
  }

  private resolveOptionLabel(field: FormFieldDefinition, value: string): string {
    const resolved = field.resolvedOptions?.find(opt => opt.value === value);
    return resolved ? resolved.label : value;
  }

  private scrollToTop(): void {
    this.stepperTopRef?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  onSubmit(): void {
    this.formErrorService.clearServerErrors(this.form);
    const step = this.currentStep;
    if (step && !step.isReview && !this.validateStep(step)) {
      return;
    }

    if (this.form.pending) {
      this.pendingNavSub?.unsubscribe();
      this.pendingNavSub = this.form.statusChanges
        .pipe(
          filter(() => !this.form.pending),
          take(1)
        )
        .subscribe(() => {
          this.cdr.markForCheck();
          this.onSubmit();
        });
      return;
    }

    if (this.form.invalid) {
      this.markAllAsTouched();
      const firstInvalidStepIndex = this.formSteps.findIndex((_, idx) => !this.isStepValid(idx));
      if (firstInvalidStepIndex !== -1) {
        this.currentStepIndex = firstInvalidStepIndex;
        this.scrollToTop();
      }
      this.cdr.markForCheck();
      this.toastService.validationWarning();
      queueMicrotask(() => focusFirstInvalidControl(this.stepperTopRef?.nativeElement));
      return;
    }

    const rawValues = this.form.getRawValue() as Record<string, unknown>;
    const corePresetPayload: Record<string, unknown> = {};
    const dynamicAttributes: Record<string, unknown> = {};

    this.schema.groups.forEach(group => {
      if (this.isGroupVisible(group)) {
        group.fields.forEach(field => {
          let val = rawValues[field.key];
          if ((field.key === 'numberPhone' || field.key === 'phoneNumber') && typeof val === 'string') {
            val = normalizePhoneToE164(val);
          } else if (field.key === 'email' && typeof val === 'string') {
            val = val.trim();
          }
          if (field.category === 'CUSTOM') {
            dynamicAttributes[field.key] = val;
          } else {
            corePresetPayload[field.key] = val;
          }
        });
      }
    });

    this.formSubmit.emit({
      ...corePresetPayload,
      dynamicAttributes,
    });
  }

  public applyServerErrors(error: unknown): ParsedApiError {
    const parsed = this.formErrorService.handleServerErrors(error, this.form, {
      showToast: true,
      focusInvalid: false,
      rootElement: this.stepperTopRef?.nativeElement,
    });

    const errorStepIndex = this.formSteps.findIndex(step =>
      step.groups.some(group =>
        group.fields.some(field => Boolean(this.form?.get(field.key)?.errors?.['serverError']))
      )
    );
    if (errorStepIndex !== -1) {
      this.currentStepIndex = errorStepIndex;
      this.scrollToTop();
    }

    this.cdr.markForCheck();
    queueMicrotask(() => focusFirstInvalidControl(this.stepperTopRef?.nativeElement));
    return parsed;
  }

  private markAllAsTouched(): void {
    Object.values(this.form.controls).forEach(control => {
      control.markAsTouched();
      control.markAsDirty();
    });
    this.cdr.markForCheck();
  }

  getFieldForRender(field: FormFieldDefinition): FormFieldDefinition {
    if (field.key !== 'commissionIds' || !field.resolvedOptions) {
      return field;
    }
    const targetSection = this.getActiveMemberSection();
    if (!targetSection) {
      return field;
    }
    const filtered = field.resolvedOptions.filter(opt => !opt.section || opt.section === targetSection);
    return {
      ...field,
      resolvedOptions: filtered,
    };
  }

  private applySectionGenderConstraints(): void {
    const restricted = this.sessionService.getRestrictedSection();
    const genderCtrl = this.form?.get('gender');
    if (!restricted || !genderCtrl) {
      return;
    }
    const genderField = this.findSchemaFieldByKey('gender');
    const matchingOpt = genderField?.resolvedOptions?.find(
      opt => this.resolveSectionFromGender(opt.value) === restricted
    );
    const targetValue = matchingOpt?.value || (restricted === 'FEMININE' ? 'FEMME' : 'HOMME');
    genderCtrl.setValue(targetValue, { emitEvent: false });
    genderCtrl.disable({ emitEvent: false });
  }

  private setupGenderCommissionSync(): void {
    const genderCtrl = this.form?.get('gender');
    if (!genderCtrl) {
      return;
    }
    this.pruneIncompatibleCommissions();
    const sub = genderCtrl.valueChanges.subscribe(() => {
      this.pruneIncompatibleCommissions();
      this.cdr.markForCheck();
    });
    this.valueChangeSubscriptions.push(sub);
  }

  private pruneIncompatibleCommissions(): void {
    const commissionCtrl = this.form?.get('commissionIds');
    const commissionField = this.findSchemaFieldByKey('commissionIds');
    const targetSection = this.getActiveMemberSection();
    if (!commissionCtrl || !commissionField?.resolvedOptions || !targetSection) {
      return;
    }
    const currentVal = commissionCtrl.value;
    if (!Array.isArray(currentVal) || currentVal.length === 0) {
      return;
    }
    const allowedIds = new Set(
      commissionField.resolvedOptions
        .filter(opt => !opt.section || opt.section === targetSection)
        .map(opt => opt.value)
    );
    const cleaned = currentVal.filter(id => allowedIds.has(String(id)));
    if (cleaned.length !== currentVal.length) {
      commissionCtrl.setValue(cleaned, { emitEvent: false });
    }
  }

  private getActiveMemberSection(): AemudSection | null {
    const restricted = this.sessionService.getRestrictedSection();
    if (restricted) {
      return restricted;
    }
    const genderVal = this.form?.getRawValue()?.['gender'];
    return genderVal ? this.resolveSectionFromGender(String(genderVal)) : null;
  }

  private resolveSectionFromGender(rawGender: string): AemudSection {
    const normalized = (rawGender || '').trim().toUpperCase();
    if (normalized === 'FEMME' || normalized === 'FEMALE' || normalized === 'F' || normalized === 'FEMININE') {
      return 'FEMININE';
    }
    return 'MASCULINE';
  }

  private findSchemaFieldByKey(key: string): FormFieldDefinition | undefined {
    for (const g of this.schema?.groups || []) {
      const found = g.fields?.find(f => f.key === key);
      if (found) return found;
    }
    return undefined;
  }
}
