import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucideCloudUpload,
  LucideEye,
  LucideFolderPlus,
  LucidePencil,
  LucidePlus,
  LucideRotateCcw,
  LucideSlidersHorizontal,
  LucideTrash2,
} from '@lucide/angular';
import { ToastrService } from 'ngx-toastr';
import {
  FieldCategory,
  FieldType,
  FormFieldDefinition,
  FormGroupDefinition,
  FormSchema,
  VisibilityCondition,
} from '../../../core/models/form-schema.model';
import { FormSchemaService } from '../../../core/services/form-schema.service';
import { DynamicFormComponent } from '../../../shared/components/dynamic-form/dynamic-form.component';
import {
  UiAccordionComponent,
  UiAccordionItemComponent,
  UiBadgeComponent,
  UiBadgeVariant,
  UiButtonDirective,
  UiDialogShellComponent,
  UiEmptyStateComponent,
  UiErrorStateComponent,
  UiFormFieldComponent,
  UiSectionComponent,
  UiSkeletonComponent,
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
    UiSectionComponent,
    UiAccordionComponent,
    UiAccordionItemComponent,
    UiBadgeComponent,
    UiButtonDirective,
    UiDialogShellComponent,
    UiFormFieldComponent,
    UiSkeletonComponent,
    UiEmptyStateComponent,
    UiErrorStateComponent,
    LucideSlidersHorizontal,
    LucideRotateCcw,
    LucideEye,
    LucideFolderPlus,
    LucidePlus,
    LucideCloudUpload,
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
  readonly toastr = inject(ToastrService);

  readonly schema = signal<FormSchema | null>(null);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);
  readonly isSaving = signal<boolean>(false);
  readonly isPreviewModalOpen = signal<boolean>(false);

  readonly groupModal = signal<GroupModalForm | null>(null);
  readonly fieldModal = signal<FieldModalForm | null>(null);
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
        this.isLoading.set(false);
      },
      error: () => {
        this.loadError.set('Impossible de charger le schéma du formulaire.');
        this.toastr.error('Impossible de charger le schéma du formulaire.', 'Erreur');
        this.isLoading.set(false);
      },
    });
  }

  saveSchema(): void {
    const current = this.schema();
    if (!current) return;

    this.isSaving.set(true);
    this.formSchemaService.updateFormSchema(current).subscribe({
      next: (updated: FormSchema) => {
        this.schema.set(updated);
        this.isSaving.set(false);
        this.toastr.success('Schéma de formulaire enregistré avec succès !', 'Succès');
      },
      error: (err: { error?: { message?: string } }) => {
        this.isSaving.set(false);
        const msg = err.error?.message || 'Erreur lors de la sauvegarde du schéma.';
        this.toastr.error(msg, 'Erreur');
      },
    });
  }

  requestResetToDefault(): void {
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
        this.isSaving.set(false);
        this.toastr.success("Formulaire réinitialisé aux valeurs d'usine.", 'Réinitialisation');
      },
      error: () => {
        this.isSaving.set(false);
        this.toastr.error('Impossible de réinitialiser le schéma.', 'Erreur');
      },
    });
  }

  // ================= GESTION DES GROUPES (SECTIONS) =================

  openAddGroupModal(): void {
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
  }

  submitGroupModal(): void {
    const modal = this.groupModal();
    const current = this.schema();
    if (!modal || !current) return;

    if (!modal.title.trim()) {
      this.toastr.warning('Veuillez renseigner le titre de la section.', 'Validation');
      return;
    }

    const visibilityCondition = this.buildVisibilityCondition(modal.visibilityTarget);

    if (modal.mode === 'create') {
      const baseCode = this.slugify(modal.title).toUpperCase() || 'CUSTOM_GRP';
      let uniqueCode = baseCode;
      let counter = 1;
      while (current.groups.some(g => g.code === uniqueCode)) {
        uniqueCode = `${baseCode}_${counter++}`;
      }

      const groupToAdd: FormGroupDefinition = {
        id: 'grp-' + uniqueCode.toLowerCase() + '-' + Date.now(),
        code: uniqueCode,
        title: modal.title.trim(),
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
      this.closeGroupModal();
      this.toastr.success(
        `Section "${groupToAdd.title}" créée avec succès. Vous pouvez y ajouter des champs.`,
        'Section Ajoutée'
      );
      return;
    }

    this.schema.set({
      ...current,
      groups: current.groups.map(g =>
        g.code === modal.groupCode
          ? {
              ...g,
              title: modal.title.trim(),
              description: modal.description.trim() || undefined,
              visibilityCondition,
            }
          : g
      ),
    });
    this.closeGroupModal();
    this.toastr.info('Section modifiée. Pensez à enregistrer vos modifications.', 'Modifié');
  }

  requestDeleteGroup(group: FormGroupDefinition): void {
    if (this.isCoreGroup(group)) {
      this.toastr.error(
        'Cette section contient des informations système indispensables et ne peut pas être supprimée.',
        'Action Interdite'
      );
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
        this.toastr.warning(`Section "${group.title}" supprimée.`, 'Suppression');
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
  }

  onFieldLabelChange(label: string): void {
    const modal = this.fieldModal();
    if (!modal || modal.mode !== 'create') return;
    if (!modal.key.trim()) {
      this.fieldModal.set({ ...modal, label, key: this.slugify(label) });
    } else {
      this.fieldModal.set({ ...modal, label });
    }
  }

  submitFieldModal(): void {
    const modal = this.fieldModal();
    const current = this.schema();
    if (!modal || !current) return;

    if (!modal.label.trim() || !modal.groupCode) {
      this.toastr.warning('Veuillez renseigner le libellé de la question.', 'Validation');
      return;
    }

    const parsedOptions = this.isChoiceType(modal.type)
      ? modal.optionsInput
          .split('\n')
          .map(o => o.trim())
          .filter(o => o.length > 0)
      : undefined;

    if (modal.mode === 'create') {
      const autoKey = modal.key.trim() || this.slugify(modal.label) || 'field_' + Date.now();
      this.schema.set({
        ...current,
        groups: current.groups.map(g => {
          if (g.code !== modal.groupCode) return g;
          const fieldToAdd: FormFieldDefinition = {
            key: autoKey,
            label: modal.label.trim(),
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
      this.toastr.info(
        `Question "${modal.label.trim()}" ajoutée. N'oubliez pas d'enregistrer les modifications.`,
        'Ajouté'
      );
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
                  label: modal.label.trim(),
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
    this.toastr.info('Question modifiée.', 'Modifié');
  }

  requestDeleteField(group: FormGroupDefinition, field: FormFieldDefinition): void {
    if (field.category === 'CORE') {
      this.toastr.error(
        'Les champs Système indispensables ne peuvent pas être supprimés.',
        'Action Interdite'
      );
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
        this.toastr.warning(`Question "${field.label}" supprimée de la section.`, 'Suppression');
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
        return { ...g, fields: fields.map((f, idx) => ({ ...f, order: idx + 1 })) };
      }),
    });
  }

  // ================= PRÉVISUALISATION & CONFIRMATIONS =================

  openPreviewModal(): void {
    this.isPreviewModalOpen.set(true);
  }

  closePreviewModal(): void {
    this.isPreviewModalOpen.set(false);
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
