import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  inject,
  Input,
  OnInit,
  Output,
} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators} from '@angular/forms';
import {LucidePlus, LucideTrash2} from '@lucide/angular';
import {
  ArabicProficiency,
  CORAN_LEVEL,
  Knowledge,
  ReligiousKnowledge,
} from '../../../../../core/models/member-data.model';
import {ToastService} from '../../../../../core/services/toast.service';
import {getControlError, hasControlError} from '../../../../../core/utils/form-error.utils';
import {
  UiButtonDirective,
  UiControlDirective,
  UiFormFieldComponent,
  UiModalComponent,
  UiSectionComponent,
} from '../../../../../shared/ui';

interface KnowledgeBookInput {
  acquired?: boolean;
  bookName?: string;
  teacherName?: string;
  learningPlace?: string;
}

const CORAN_LEVEL_OPTIONS: readonly { value: CORAN_LEVEL; label: string }[] = [
  { value: CORAN_LEVEL.NONE, label: 'Aucun / Débutant' },
  { value: CORAN_LEVEL.AMMAH, label: 'Juz Amma' },
  { value: CORAN_LEVEL.TABAARAKA, label: 'Juz Tabaraka' },
  { value: CORAN_LEVEL.MUDJADALA, label: 'Juz Al-Mujadila' },
  { value: CORAN_LEVEL.YASIN, label: 'Sourate Yasin' },
  { value: CORAN_LEVEL.FURQANA, label: 'Al-Furqan / Coran complet' },
];

const ARABIC_PROFICIENCY_OPTIONS: readonly { value: ArabicProficiency; label: string }[] = [
  { value: ArabicProficiency.CANNOT_READ, label: 'Ne sait pas lire' },
  { value: ArabicProficiency.READ_ONLY, label: 'Lit uniquement' },
  { value: ArabicProficiency.READ_AND_UNDERSTAND, label: 'Lit et comprend' },
];

@Component({
  selector: 'app-edit-religious-knowledge-modal',
  imports: [
    ReactiveFormsModule,
    UiModalComponent,
    UiSectionComponent,
    UiFormFieldComponent,
    UiControlDirective,
    UiButtonDirective,
    LucidePlus,
    LucideTrash2,
  ],
  templateUrl: './edit-religious-knowledge-modal.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditReligiousKnowledgeModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly toastService = inject(ToastService);

  @Input() initialData?: ReligiousKnowledge | null;
  @Input() isSaving = false;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<ReligiousKnowledge>();

  readonly coranLevelOptions = CORAN_LEVEL_OPTIONS;
  readonly arabicProficiencyOptions = ARABIC_PROFICIENCY_OPTIONS;

  knowledgeForm!: FormGroup;

  get fiqh(): FormArray<FormGroup> {
    return this.knowledgeForm.get('fiqh') as FormArray<FormGroup>;
  }

  get aqida(): FormArray<FormGroup> {
    return this.knowledgeForm.get('aqida') as FormArray<FormGroup>;
  }

  ngOnInit(): void {
    const initialCoran = Object.values(CORAN_LEVEL).includes(this.initialData?.coranLevel as CORAN_LEVEL)
      ? (this.initialData!.coranLevel as CORAN_LEVEL)
      : CORAN_LEVEL.NONE;
    const initialArabic = Object.values(ArabicProficiency).includes(
      this.initialData?.arabicProficiency as ArabicProficiency
    )
      ? (this.initialData!.arabicProficiency as ArabicProficiency)
      : ArabicProficiency.CANNOT_READ;

    this.knowledgeForm = this.fb.group({
      coranLevel: [initialCoran, Validators.required],
      arabicProficiency: [initialArabic, Validators.required],
      fiqh: this.fb.array([]),
      aqida: this.fb.array([]),
    });

    const initialFiqh = this.initialData?.fiqhs ?? this.initialData?.fiqh ?? [];
    initialFiqh.forEach(item => this.fiqh.push(this.createKnowledgeItem(item)));
    this.initialData?.aqida?.forEach(item => this.aqida.push(this.createKnowledgeItem(item)));

    this.knowledgeForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  createKnowledgeItem(data?: KnowledgeBookInput): FormGroup {
    return this.fb.group({
      acquired: [data?.acquired ?? true],
      bookName: [data?.bookName || '', Validators.required],
      teacherName: [data?.teacherName || ''],
      learningPlace: [data?.learningPlace || ''],
    });
  }

  getBookError(group: FormGroup): string | null {
    const ctrl = group.get('bookName');
    if (!hasControlError(ctrl)) return null;
    return getControlError(ctrl, { label: 'Nom du livre' });
  }

  addItem(type: 'fiqh' | 'aqida'): void {
    const formArray = this.knowledgeForm.get(type) as FormArray<FormGroup>;
    formArray.push(this.createKnowledgeItem());
  }

  removeItem(type: 'fiqh' | 'aqida', index: number): void {
    const formArray = this.knowledgeForm.get(type) as FormArray<FormGroup>;
    formArray.removeAt(index);
  }

  onSave(): void {
    if (this.knowledgeForm.invalid) {
      this.knowledgeForm.markAllAsTouched();
      this.cdr.markForCheck();
      this.toastService.validationWarning('Veuillez renseigner le titre de chaque ouvrage ajouté.');
      return;
    }
    const raw = this.knowledgeForm.getRawValue() as {
      coranLevel: CORAN_LEVEL;
      arabicProficiency: ArabicProficiency;
      aqida: Knowledge[];
      fiqh: Knowledge[];
    };
    this.save.emit({
      coranLevel: raw.coranLevel,
      arabicProficiency: raw.arabicProficiency,
      aqida: raw.aqida,
      fiqhs: raw.fiqh,
    });
  }

  onClose(): void {
    this.closed.emit();
  }
}
