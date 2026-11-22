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
  ViewChild
} from '@angular/core';

import {FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators} from '@angular/forms';
import {Subscription} from 'rxjs';
import {FormFieldDefinition, FormGroupDefinition, FormSchema} from '../../../core/models/form-schema.model';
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
    imports: [ReactiveFormsModule, DynamicFieldComponent],
    templateUrl: './dynamic-form.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    styleUrls: ['./dynamic-form.component.scss']
})
export class DynamicFormComponent implements OnInit, OnChanges, OnDestroy {
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  @Input() schema!: FormSchema;
  @Input() initialValues?: Record<string, unknown>;
  @Input() submitButtonText: string = 'Enregistrer';
  @Input() isSubmitting: boolean = false;
  @Input() isStepper: boolean = true;
  @Input() showReviewStep: boolean = true;

  @Output() formSubmit = new EventEmitter<Record<string, unknown>>();
  @ViewChild('stepperTop') stepperTopRef?: ElementRef;
  @ViewChild('desktopTrackScrollContainer') desktopTrackScrollContainer?: ElementRef;

  form!: FormGroup;
  currentStepIndex: number = 0;
  private valueChangeSubscriptions: Subscription[] = [];

  private static readonly STEP_IDENTITY_CODES = new Set(['PERSONAL_INFO', 'CONTACT_INFO']);
  private static readonly STEP_PROFILE_CODES = new Set(['PIVOT_STATUS', 'ACADEMIC_INFO', 'ALUMNI_PROFILE']);

  ngOnInit(): void {
    this.buildForm();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['schema'] && !changes['schema'].firstChange)
        || (changes['initialValues'] && !changes['initialValues'].firstChange)) {
      this.buildForm();
    }
  }

  ngOnDestroy(): void {
    this.valueChangeSubscriptions.forEach(sub => sub.unsubscribe());
  }

  /**
   * Retourne la liste ordonnée des groupes visibles et non vides.
   */
  get visibleGroups(): FormGroupDefinition[] {
    if (!this.schema || !this.schema.groups) return [];
    return this.schema.groups
      .filter(g => this.isGroupVisible(g) && (g.fields?.length ?? 0) > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }

  /**
   * Regroupe les sections logiques en 3 grandes étapes métier (+ étape Récapitulatif).
   */
  get wizardSteps(): WizardStep[] {
    const groups = this.visibleGroups;
    if (groups.length === 0) return [];

    if (!this.isStepper) {
      return [{
        id: 'step-all',
        title: 'Fiche Membre',
        description: '',
        isReview: false,
        groups
      }];
    }

    const identityGroups: FormGroupDefinition[] = [];
    const profileGroups: FormGroupDefinition[] = [];
    const associationGroups: FormGroupDefinition[] = [];

    for (const group of groups) {
      const code = (group.code || '').toUpperCase();
      if (DynamicFormComponent.STEP_IDENTITY_CODES.has(code)) {
        identityGroups.push(group);
      } else if (
        DynamicFormComponent.STEP_PROFILE_CODES.has(code)
        || group.visibilityCondition?.dependsOn === 'isStudent'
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
        description: 'État civil, coordonnées téléphoniques et adresses du membre',
        isReview: false,
        groups: identityGroups
      });
    }

    if (profileGroups.length > 0) {
      steps.push({
        id: 'step-profile',
        title: 'Profil & Parcours',
        description: 'Statut (Étudiant actif ou Alumni) et parcours académique ou professionnel',
        isReview: false,
        groups: profileGroups
      });
    }

    if (associationGroups.length > 0) {
      steps.push({
        id: 'step-associations',
        title: 'Vie Associative & Compléments',
        description: 'Parcours spirituel, engagements dans les clubs/commissions et questions spécifiques',
        isReview: false,
        groups: associationGroups
      });
    }

    if (this.showReviewStep && steps.length > 0) {
      steps.push({
        id: 'step-review',
        title: 'Récapitulatif',
        description: 'Vérifiez l\'ensemble des informations saisies avant d\'enregistrer l\'inscription',
        isReview: true,
        groups: []
      });
    }

    return steps;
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

  get progressPercentage(): number {
    const total = this.wizardSteps.length;
    if (total <= 1) return 100;
    return Math.round(((this.currentStepIndex + 1) / total) * 100);
  }

  get totalFieldsInCurrentStep(): number {
    const step = this.currentStep;
    if (!step) return 0;
    return step.groups.reduce((sum, g) => sum + (g.fields?.length ?? 0), 0);
  }

  /**
   * Construit le FormGroup réactif complet à partir du schéma.
   */
  private buildForm(): void {
    if (!this.schema || !this.schema.groups) return;

    this.valueChangeSubscriptions.forEach(sub => sub.unsubscribe());
    this.valueChangeSubscriptions = [];

    const groupControls: Record<string, FormControl> = {};

    this.schema.groups.forEach(group => {
      group.fields.forEach(field => {
        const initialVal = this.getInitialValue(field);
        const validators = this.buildValidators(field);
        groupControls[field.key] = new FormControl(initialVal, validators);
      });
    });

    this.form = this.fb.group(groupControls);

    this.setupConditionalVisibilityListeners();
    this.updateConditionalValidators();

    if (this.currentStepIndex >= this.wizardSteps.length) {
      this.currentStepIndex = Math.max(0, this.wizardSteps.length - 1);
    }
    this.cdr.markForCheck();
  }

  private getInitialValue(field: FormFieldDefinition): unknown {
    if (this.initialValues && this.initialValues[field.key] !== undefined) {
      return this.initialValues[field.key];
    }
    if (field.defaultValue !== undefined && field.defaultValue !== null) {
      return field.defaultValue;
    }
    if (field.type === 'BOOLEAN') {
      return false;
    }
    if (field.type === 'MULTI_SELECT') {
      return [];
    }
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

    if (this.isFieldMandatory(field)) {
      if (field.type !== 'BOOLEAN') {
        validators.push(Validators.required);
      }
    }

    if (field.key === 'email') {
      validators.push(Validators.email);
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
      if (field.validation.pattern && field.validation.pattern.trim().length > 0) {
        validators.push(Validators.pattern(field.validation.pattern));
      }
    }

    return validators;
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
        control.updateValueAndValidity({emitEvent: false});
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
    return (group.code || '').toUpperCase() === 'PIVOT_STATUS'
      || (group.fields?.length === 1 && group.fields[0].key === 'isStudent');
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

  // ================= NAVIGATION DANS LE STEPPER =================

  isStepValid(stepIndex: number): boolean {
    const step = this.wizardSteps[stepIndex];
    if (!step || !this.form || step.isReview) return true;

    return step.groups.every(group =>
      group.fields.every(field => {
        const ctrl = this.form.get(field.key);
        return !ctrl || ctrl.valid;
      })
    );
  }

  goToStep(targetIndex: number): void {
    const steps = this.wizardSteps;
    if (targetIndex < 0 || targetIndex >= steps.length) return;

    if (targetIndex <= this.currentStepIndex) {
      this.currentStepIndex = targetIndex;
      this.scrollToTop();
      return;
    }

    // Lors d'un saut vers l'avant, valider toutes les étapes intermédiaires
    for (let idx = this.currentStepIndex; idx < targetIndex; idx++) {
      if (!this.validateStep(steps[idx])) {
        this.currentStepIndex = idx;
        this.scrollToTop();
        return;
      }
    }

    this.currentStepIndex = targetIndex;
    this.scrollToTop();
  }

  nextStep(): void {
    const step = this.currentStep;
    if (step && !this.validateStep(step)) {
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

  private validateStep(step: WizardStep): boolean {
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

    return !hasErrors;
  }

  // ================= HELPERS DU RÉCAPITULATIF =================

  getReviewFullName(): string {
    const first = (this.form?.get('firstname')?.value || '').trim();
    const last = (this.form?.get('name')?.value || '').trim();
    const combined = `${first} ${last}`.trim();
    return combined || 'Nouveau membre';
  }

  getReviewHighlightMeta(): {label: string; value: string}[] {
    const isStudent = this.isStudentSelected();
    const items: {label: string; value: string}[] = [
      {label: 'Profil', value: isStudent ? 'Étudiant actif' : 'Alumni / Diplômé'},
      {label: 'Email', value: this.form?.get('email')?.value || 'Non renseigné'},
      {label: 'Téléphone', value: this.form?.get('numberPhone')?.value || 'Non renseigné'}
    ];

    if (isStudent) {
      const bourseField = this.findFieldByKey('bourseId');
      items.push({
        label: 'Bourse',
        value: bourseField ? (this.getReviewScalarValue(bourseField) || 'Non renseignée') : 'Non renseignée'
      });
    } else {
      items.push({
        label: 'Profession',
        value: this.form?.get('currentProfession')?.value || 'Non renseignée'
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
    if (resolved) return resolved.label;
    return value;
  }

  private scrollToTop(): void {
    if (this.stepperTopRef) {
      this.stepperTopRef.nativeElement.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
    this.scrollActiveChipIntoView();
  }

  private scrollActiveChipIntoView(): void {
    setTimeout(() => {
      if (this.desktopTrackScrollContainer) {
        const dContainer = this.desktopTrackScrollContainer.nativeElement as HTMLElement;
        const dActiveItem = dContainer.querySelector('.step-item.active') as HTMLElement;
        if (dActiveItem) {
          const dScrollLeft = dActiveItem.offsetLeft - (dContainer.offsetWidth / 2) + (dActiveItem.offsetWidth / 2);
          dContainer.scrollTo({left: Math.max(0, dScrollLeft), behavior: 'smooth'});
        }
      }
    }, 50);
  }

  /**
   * Traitement et soumission finale du formulaire.
   */
  onSubmit(): void {
    const step = this.currentStep;
    if (step && !step.isReview && !this.validateStep(step)) {
      return;
    }

    if (this.form.invalid) {
      this.markAllAsTouched();
      const firstInvalidStepIndex = this.formSteps.findIndex((_, idx) => !this.isStepValid(idx));
      if (firstInvalidStepIndex !== -1) {
        this.currentStepIndex = firstInvalidStepIndex;
        this.scrollToTop();
      }
      return;
    }

    const rawValues = this.form.value;
    const corePresetPayload: Record<string, unknown> = {};
    const dynamicAttributes: Record<string, unknown> = {};

    this.schema.groups.forEach(group => {
      if (this.isGroupVisible(group)) {
        group.fields.forEach(field => {
          const val = rawValues[field.key];
          if (field.category === 'CUSTOM') {
            dynamicAttributes[field.key] = val;
          } else {
            corePresetPayload[field.key] = val;
          }
        });
      }
    });

    const finalPayload = {
      ...corePresetPayload,
      dynamicAttributes
    };

    this.formSubmit.emit(finalPayload);
  }

  private markAllAsTouched(): void {
    Object.values(this.form.controls).forEach(control => {
      control.markAsTouched();
      control.markAsDirty();
    });
  }
}
