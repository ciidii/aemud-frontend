import {ChangeDetectionStrategy, Component, computed, inject, OnInit, signal} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {
  LucideArrowDown,
  LucideArrowLeft,
  LucideArrowRight,
  LucideArrowUp,
  LucideCloudUpload,
  LucideEye,
  LucideFolderPlus,
  LucideLayers,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideTrash2,
} from '@lucide/angular';
import {
  FieldCategory,
  FieldType,
  FormFieldDefinition,
  FormGroupDefinition,
  FormSchema,
  VisibilityCondition,
} from '../../../core/models/form-schema.model';
import {FormSchemaService} from '../../../core/services/form-schema.service';
import {SessionService} from '../../../core/services/session.service';
import {ToastService} from '../../../core/services/toast.service';
import {DynamicFormComponent} from '../../../shared/components/dynamic-form/dynamic-form.component';
import {
  UiBadgeComponent,
  UiBadgeVariant,
  UiButtonDirective,
  UiCalloutComponent,
  UiControlDirective,
  UiDialogShellComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiSkeletonComponent,
  UiTabComponent,
  UiTabsComponent,
} from '../../../shared/ui';

type VisibilityTarget = 'ALL' | 'STUDENT' | 'ALUMNI';

interface GroupModalForm {
  mode: 'create' | 'edit';
  groupCode?: string;
  title: string;
  description: string;
  visibilityTarget: VisibilityTarget;
}

interface FieldModalForm {
  mode: 'create' | 'edit';
  groupCode: string;
  key: string;
  label: string;
  category: FieldCategory;
  type: FieldType;
  isRequired: boolean;
  placeholder: string;
  optionsInput: string;
}

interface FieldModalErrors {
  label?: string;
  options?: string;
}

interface ConfirmDialogState {
  title: string;
  subtitle: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

@Component({
  selector: 'app-form-schema-admin',
  imports: [
    FormsModule,
    DynamicFormComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiCalloutComponent,
    UiControlDirective,
    UiDialogShellComponent,
    UiFormFieldComponent,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    UiTabsComponent,
    UiTabComponent,
    LucideRotateCcw,
    LucideEye,
    LucideFolderPlus,
    LucideLayers,
    LucidePlus,
    LucideCloudUpload,
    LucideArrowLeft,
    LucideArrowRight,
    LucideArrowUp,
    LucideArrowDown,
    LucidePencil,
    LucideTrash2,
  ],
  templateUrl: './form-schema-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./form-schema-admin.component.scss'],
})
export class FormSchemaAdminComponent implements OnInit {
  private readonly formSchemaService = inject(FormSchemaService);
  private readonly sessionService = inject(SessionService);
  readonly toastService = inject(ToastService);

  readonly canUpdate = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('FORM_SCHEMA_UPDATE');
  });
  readonly canReset = computed(() => {
    this.sessionService.currentUser();
    return this.sessionService.hasPermission('FORM_SCHEMA_RESET');
  });

  readonly viewMode = signal<'editor' | 'preview'>('editor');
  readonly selectedGroupCode = signal<string>('');
  readonly schema = signal<FormSchema | null>(null);
  private readonly savedSnapshot = signal<string>('');
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);

  readonly sectionsCount = computed(() => this.schema()?.groups.length ?? null);
  readonly totalFieldsCount = computed(() =>
    (this.schema()?.groups ?? []).reduce((sum, g) => sum + g.fields.length, 0)
  );
  readonly activeGroupCode = computed(() => {
    const groups = this.schema()?.groups ?? [];
    if (groups.length === 0) return '';
    const current = this.selectedGroupCode();
    return groups.some((g) => g.code === current) ? current : groups[0].code;
  });
  readonly hasUnsavedChanges = computed(() => {
    const current = this.schema();
    const baseline = this.savedSnapshot();
    if (!current || !baseline) return false;
    return JSON.stringify(current) !== baseline;
  });

  readonly groupModal = signal<GroupModalForm | null>(null);
  readonly groupModalError = signal<string | null>(null);
  readonly fieldModal = signal<FieldModalForm | null>(null);
  readonly fieldModalErrors = signal<FieldModalErrors>({});
  readonly confirmDialog = signal<ConfirmDialogState | null>(null);

  readonly availableFieldTypes: { value: FieldType; label: string }[] = [
    { value: 'TEXT', label: 'Texte court' },
    { value: 'TEXTAREA', label: 'Texte long (Zone de texte)' },
    { value: 'NUMBER', label: 'Nombre' },
    { value: 'BOOLEAN', label: 'Bouton interrupteur (Oui/Non)' },
    { value: 'DATE', label: 'Date' },
    { value: 'SELECT', label: 'Liste déroulante (Choix unique)' },
    { value: 'MULTI_SELECT', label: 'Choix multiples (Cases à cocher)' },
    { value: 'RADIO', label: 'Boutons radio (Choix unique)' },
  ];

  ngOnInit(): void {
    this.loadSchema();
  }

  loadSchema(): void {
    this.isLoading.set(true);
    this.loadError.set(null);
    this.formSchemaService.getFormSchema().subscribe({
      next: (data: FormSchema) => {
        this.schema.set(data);
        this.savedSnapshot.set(JSON.stringify(data));
        this.isLoading.set(false);
      },
      error: (err: unknown) => {
        this.loadError.set('Impossible de charger le schéma du formulaire.');
        this.toastService.fromApiError(err, 'Impossible de charger le schéma du formulaire.');
        this.isLoading.set(false);
      },
    });
  }

  saveSchema(): void {
    const current = this.schema();
    if (!current || !this.canUpdate() || this.isSaving()) return;

    this.isSaving.set(true);
    this.formSchemaService.updateFormSchema(current).subscribe({
      next: (updated: FormSchema) => {
        this.schema.set(updated);
        this.savedSnapshot.set(JSON.stringify(updated));
        this.isSaving.set(false);
        this.toastService.success('Schéma de formulaire enregistré avec succès !');
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        this.toastService.fromApiError(err, 'Erreur lors de la sauvegarde du schéma.');
      },
    });
  }

  discardChanges(): void {
    const baseline = this.savedSnapshot();
    if (!baseline) return;
    this.schema.set(JSON.parse(baseline) as FormSchema);
    this.toastService.info('Modifications non enregistrées annulées.');
  }

  requestResetToDefault(): void {
    if (!this.canReset()) return;
    this.confirmDialog.set({
      title: "Réinitialiser aux valeurs d'usine",
      subtitle: 'Action irréversible sur le schéma non publié',
      message:
        "Êtes-vous sûr de vouloir réinitialiser le formulaire aux valeurs d'usine officielles ? Tous les groupes et champs personnalisés seront réinitialisés.",
      confirmLabel: 'Réinitialiser',
      onConfirm: () => this.executeResetToDefault(),
    });
  }

  private executeResetToDefault(): void {
    this.confirmDialog.set(null);
    this.isSaving.set(true);
    this.formSchemaService.resetFormSchema().subscribe({
      next: (resetSchema: FormSchema) => {
        this.schema.set(resetSchema);
        this.savedSnapshot.set(JSON.stringify(resetSchema));
        this.isSaving.set(false);
        this.toastService.success("Formulaire réinitialisé aux valeurs d'usine.");
      },
      error: (err: unknown) => {
        this.isSaving.set(false);
        this.toastService.fromApiError(err, 'Impossible de réinitialiser le schéma.');
      },
    });
  }

  // ================= GESTION DES GROUPES (SECTIONS) =================

  openAddGroupModal(): void {
    this.groupModalError.set(null);
    this.groupModal.set({
      mode: 'create',
      title: '',
      description: '',
      visibilityTarget: 'ALL',
    });
  }

  openEditGroupModal(group: FormGroupDefinition): void {
    let visibilityTarget: VisibilityTarget = 'ALL';
    if (group.visibilityCondition?.dependsOn === 'isStudent') {
      visibilityTarget = group.visibilityCondition.equals === true ? 'STUDENT' : 'ALUMNI';
    }
    this.groupModalError.set(null);
    this.groupModal.set({
      mode: 'edit',
      groupCode: group.code,
      title: group.title,
      description: group.description || '',
      visibilityTarget,
    });
  }

  closeGroupModal(): void {
    this.groupModal.set(null);
    this.groupModalError.set(null);
  }

  onGroupTitleChange(title: string): void {
    const modal = this.groupModal();
    if (!modal) return;
    this.groupModal.set({ ...modal, title });
    this.groupModalError.set(null);
  }

  submitGroupModal(): void {
    const modal = this.groupModal();
    const current = this.schema();
    if (!modal || !current) return;

    const trimmedTitle = modal.title.trim();
    if (!trimmedTitle) {
      const msg = 'Le titre de la section est obligatoire.';
      this.groupModalError.set(msg);
      this.toastService.validationWarning(msg);
      return;
    }

    const normalizedTitle = trimmedTitle.toLowerCase();
    const duplicateGroup = current.groups.find(
      g => g.code !== modal.groupCode && g.title.trim().toLowerCase() === normalizedTitle
    );
    if (duplicateGroup) {
      const msg = `Une section intitulée "${trimmedTitle}" existe déjà.`;
      this.groupModalError.set(msg);
      this.toastService.warning(msg);
      return;
    }

    this.groupModalError.set(null);
    const visibilityCondition = this.buildVisibilityCondition(modal.visibilityTarget);

    if (modal.mode === 'create') {
      const baseCode = this.slugify(trimmedTitle).toUpperCase() || 'CUSTOM_GRP';
      let uniqueCode = baseCode;
      let counter = 1;
      while (current.groups.some(g => g.code === uniqueCode)) {
        uniqueCode = `${baseCode}_${counter++}`;
      }

      const groupToAdd: FormGroupDefinition = {
        id: 'grp-' + uniqueCode.toLowerCase() + '-' + Date.now(),
        code: uniqueCode,
        title: trimmedTitle,
        description: modal.description.trim() || undefined,
        order: current.groups.length + 1,
        isActive: true,
        visibilityCondition,
        fields: [],
      };

      this.schema.set({
        ...current,
        groups: [...current.groups, groupToAdd],
      });
      this.selectedGroupCode.set(groupToAdd.code);
      this.closeGroupModal();
      this.toastService.success(`Section "${groupToAdd.title}" créée avec succès.`, {
        description: 'Vous pouvez maintenant y ajouter des champs.',
      });
      return;
    }

    this.schema.set({
      ...current,
      groups: current.groups.map(g =>
        g.code === modal.groupCode
          ? {
              ...g,
              title: trimmedTitle,
              description: modal.description.trim() || undefined,
              visibilityCondition,
            }
          : g
      ),
    });
    this.closeGroupModal();
    this.toastService.info('Section modifiée.', {
      description: 'Pensez à enregistrer vos modifications.',
    });
  }

  requestDeleteGroup(group: FormGroupDefinition): void {
    if (this.isCoreGroup(group)) {
      this.toastService.error('Action interdite', {
        description:
          'Cette section contient des informations système indispensables et ne peut pas être supprimée.',
      });
      return;
    }

    this.confirmDialog.set({
      title: 'Supprimer la section',
      subtitle: 'Les questions associées seront retirées',
      message: `Confirmez-vous la suppression de la section "${group.title}" et de tous ses champs associés ?`,
      confirmLabel: 'Supprimer',
      onConfirm: () => {
        const current = this.schema();
        if (!current) return;
        const remaining = current.groups
          .filter(g => g.code !== group.code)
          .map((g, idx) => ({ ...g, order: idx + 1 }));
        this.schema.set({ ...current, groups: remaining });
        this.confirmDialog.set(null);
        this.toastService.warning(`Section "${group.title}" supprimée.`);
      },
    });
  }

  isCoreGroup(group: FormGroupDefinition): boolean {
    return group.fields.some(f => f.category === 'CORE');
  }

  moveGroup(index: number, delta: -1 | 1): void {
    const current = this.schema();
    if (!current) return;
    const target = index + delta;
    if (target < 0 || target >= current.groups.length) return;

    const groups = [...current.groups];
    [groups[index], groups[target]] = [groups[target], groups[index]];
    this.schema.set({
      ...current,
      groups: groups.map((g, idx) => ({ ...g, order: idx + 1 })),
    });
  }

  onGroupActiveToggle(groupCode: string, event: Event): void {
    const active = (event.target as HTMLInputElement).checked;
    this.setGroupActive(groupCode, active);
  }

  setGroupActive(groupCode: string, active: boolean): void {
    const current = this.schema();
    if (!current) return;
    this.schema.set({
      ...current,
      groups: current.groups.map(g => (g.code === groupCode ? { ...g, isActive: active, active } : g)),
    });
  }

  // ================= GESTION DES CHAMPS =================

  openAddFieldModal(groupCode?: string): void {
    const current = this.schema();
    this.fieldModalErrors.set({});
    this.fieldModal.set({
      mode: 'create',
      groupCode: groupCode || current?.groups[0]?.code || '',
      key: '',
      label: '',
      category: 'CUSTOM',
      type: 'TEXT',
      isRequired: false,
      placeholder: '',
      optionsInput: '',
    });
  }

  openEditFieldModal(groupCode: string, field: FormFieldDefinition): void {
    this.fieldModalErrors.set({});
    this.fieldModal.set({
      mode: 'edit',
      groupCode,
      key: field.key,
      label: field.label,
      category: field.category,
      type: field.type,
      isRequired: this.isFieldMandatory(field),
      placeholder: field.placeholder || '',
      optionsInput: field.options ? field.options.join('\n') : '',
    });
  }

  closeFieldModal(): void {
    this.fieldModal.set(null);
    this.fieldModalErrors.set({});
  }

  onFieldLabelChange(label: string): void {
    const modal = this.fieldModal();
    if (!modal) return;
    this.fieldModalErrors.update(curr => ({ ...curr, label: undefined }));
    if (modal.mode === 'create' && !modal.key.trim()) {
      this.fieldModal.set({ ...modal, label, key: this.slugify(label) });
    } else {
      this.fieldModal.set({ ...modal, label });
    }
  }

  onFieldOptionsChange(optionsInput: string): void {
    const modal = this.fieldModal();
    if (!modal) return;
    this.fieldModalErrors.update(curr => ({ ...curr, options: undefined }));
    this.fieldModal.set({ ...modal, optionsInput });
  }

  submitFieldModal(): void {
    const modal = this.fieldModal();
    const current = this.schema();
    if (!modal || !current) return;

    const errors: FieldModalErrors = {};
    const trimmedLabel = modal.label.trim();
    const normalizedLabel = trimmedLabel.toLowerCase();

    if (!trimmedLabel || !modal.groupCode) {
      errors.label = "L'intitulé de la question est obligatoire.";
    } else {
      const targetGroup = current.groups.find(g => g.code === modal.groupCode);
      const duplicateLabel = targetGroup?.fields.some(
        f => f.key !== modal.key && f.label.trim().toLowerCase() === normalizedLabel
      );
      if (duplicateLabel) {
        errors.label = `Une question intitulée "${trimmedLabel}" existe déjà dans cette section.`;
      }
    }

    const parsedOptions = this.isChoiceType(modal.type)
      ? modal.optionsInput
          .split('\n')
          .map(o => o.trim())
          .filter(o => o.length > 0)
      : undefined;

    if (this.isChoiceType(modal.type)) {
      if (!parsedOptions || parsedOptions.length === 0) {
        errors.options = 'Veuillez saisir au moins un choix (un par ligne).';
      } else {
        const lowerOpts = parsedOptions.map(o => o.toLowerCase());
        if (new Set(lowerOpts).size !== lowerOpts.length) {
          errors.options = 'Les choix contiennent des doublons. Veuillez n’indiquer chaque option qu’une fois.';
        }
      }
    }

    if (errors.label || errors.options) {
      this.fieldModalErrors.set(errors);
      this.toastService.validationWarning(errors.label || errors.options || 'Formulaire invalide.');
      return;
    }

    this.fieldModalErrors.set({});

    if (modal.mode === 'create') {
      const baseKey = modal.key.trim() || this.slugify(trimmedLabel) || 'field_' + Date.now();
      const allKeys = new Set(current.groups.flatMap(g => g.fields.map(f => f.key)));
      let uniqueKey = baseKey;
      let suffix = 1;
      while (allKeys.has(uniqueKey)) {
        uniqueKey = `${baseKey}_${suffix++}`;
      }

      this.schema.set({
        ...current,
        groups: current.groups.map(g => {
          if (g.code !== modal.groupCode) return g;
          const fieldToAdd: FormFieldDefinition = {
            key: uniqueKey,
            label: trimmedLabel,
            category: 'CUSTOM',
            type: modal.type,
            isRequired: modal.isRequired,
            placeholder: modal.placeholder.trim() || undefined,
            options: parsedOptions,
            order: g.fields.length + 1,
          };
          return { ...g, fields: [...g.fields, fieldToAdd] };
        }),
      });
      this.closeFieldModal();
      this.toastService.info(`Question "${trimmedLabel}" ajoutée.`, {
        description: "N'oubliez pas d'enregistrer les modifications.",
      });
      return;
    }

    this.schema.set({
      ...current,
      groups: current.groups.map(g => {
        if (g.code !== modal.groupCode) return g;
        return {
          ...g,
          fields: g.fields.map(f =>
            f.key === modal.key
              ? {
                  ...f,
                  label: trimmedLabel,
                  placeholder: modal.placeholder.trim() || undefined,
                  isRequired: modal.category === 'CORE' ? f.isRequired : modal.isRequired,
                  options: parsedOptions,
                }
              : f
          ),
        };
      }),
    });
    this.closeFieldModal();
    this.toastService.info('Question modifiée.');
  }

  requestDeleteField(group: FormGroupDefinition, field: FormFieldDefinition): void {
    if (field.category === 'CORE') {
      this.toastService.error('Action interdite', {
        description: 'Les champs Système indispensables ne peuvent pas être supprimés.',
      });
      return;
    }

    this.confirmDialog.set({
      title: 'Supprimer la question',
      subtitle: group.title,
      message: `Confirmez-vous la suppression de la question "${field.label}" ?`,
      confirmLabel: 'Supprimer',
      onConfirm: () => {
        const current = this.schema();
        if (!current) return;
        this.schema.set({
          ...current,
          groups: current.groups.map(g =>
            g.code === group.code
              ? {
                  ...g,
                  fields: g.fields
                    .filter(f => f.key !== field.key)
                    .map((f, idx) => ({ ...f, order: idx + 1 })),
                }
              : g
          ),
        });
        this.confirmDialog.set(null);
        this.toastService.warning(`Question "${field.label}" supprimée de la section.`);
      },
    });
  }

  moveField(groupCode: string, index: number, delta: -1 | 1): void {
    const current = this.schema();
    if (!current) return;

    this.schema.set({
      ...current,
      groups: current.groups.map(g => {
        if (g.code !== groupCode) return g;
        const target = index + delta;
        if (target < 0 || target >= g.fields.length) return g;
        const fields = [...g.fields];
        [fields[index], fields[target]] = [fields[target], fields[index]];
        return {
          ...g,
          fields: fields.map((f, idx) => ({ ...f, order: idx + 1 })),
        };
      }),
    });
  }

  // ================= PRÉVISUALISATION & CONFIRMATIONS =================

  setViewMode(mode: 'editor' | 'preview'): void {
    this.viewMode.set(mode);
  }

  onGroupTabChange(code: string): void {
    if (code) {
      this.selectedGroupCode.set(code);
    }
  }

  closeConfirmDialog(): void {
    this.confirmDialog.set(null);
  }

  // ================= UTILITAIRES =================

  isChoiceType(type: FieldType): boolean {
    return type === 'SELECT' || type === 'RADIO' || type === 'MULTI_SELECT';
  }

  isTextLikeType(type: FieldType): boolean {
    return type === 'TEXT' || type === 'TEXTAREA' || type === 'NUMBER';
  }

  getCategoryLabel(category: FieldCategory): string {
    switch (category) {
      case 'CORE':
        return 'Système';
      case 'PRESET':
        return 'Standard';
      case 'CUSTOM':
        return 'Personnalisé';
    }
  }

  getCategoryBadgeVariant(category: FieldCategory): UiBadgeVariant {
    switch (category) {
      case 'CORE':
        return 'info';
      case 'PRESET':
        return 'warning';
      case 'CUSTOM':
        return 'success';
    }
  }

  getTypeLabel(type: FieldType): string {
    switch (type) {
      case 'TEXT':
        return 'Texte court';
      case 'TEXTAREA':
        return 'Texte long';
      case 'NUMBER':
        return 'Nombre';
      case 'BOOLEAN':
        return 'Oui / Non';
      case 'DATE':
        return 'Date';
      case 'SELECT':
        return 'Liste déroulante';
      case 'MULTI_SELECT':
        return 'Choix multiples';
      case 'RADIO':
        return 'Choix unique';
    }
  }

  getVisibilityConditionLabel(condition?: VisibilityCondition): string {
    if (!condition) return '';
    if (condition.dependsOn === 'isStudent') {
      return condition.equals === true ? 'Étudiants uniquement' : 'Alumni uniquement';
    }
    return `${condition.dependsOn} = ${String(condition.equals)}`;
  }

  isGroupActive(group: FormGroupDefinition): boolean {
    return group.isActive ?? group.active ?? true;
  }

  isFieldMandatory(field: FormFieldDefinition): boolean {
    return field.isRequired ?? field.required ?? false;
  }

  private buildVisibilityCondition(target: VisibilityTarget): VisibilityCondition | undefined {
    if (target === 'STUDENT') return { dependsOn: 'isStudent', equals: true };
    if (target === 'ALUMNI') return { dependsOn: 'isStudent', equals: false };
    return undefined;
  }

  private slugify(text: string): string {
    return text
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9 ]/g, '')
      .replace(/\s+(.)/g, (_, c: string) => c.toUpperCase())
      .replace(/\s+/g, '');
  }
}
