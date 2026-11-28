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
import {ReligiousKnowledge} from '../../../../../core/models/member-data.model';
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
  bookName?: string;
  teacherName?: string;
  learningPlace?: string;
}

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

  @Input() initialData!: ReligiousKnowledge;
  @Output() closed = new EventEmitter<void>();
  @Output() save = new EventEmitter<ReligiousKnowledge>();

  knowledgeForm!: FormGroup;

  get fiqh(): FormArray<FormGroup> {
    return this.knowledgeForm.get('fiqh') as FormArray<FormGroup>;
  }

  get aqida(): FormArray<FormGroup> {
    return this.knowledgeForm.get('aqida') as FormArray<FormGroup>;
  }

  ngOnInit(): void {
    this.knowledgeForm = this.fb.group({
      coranLevel: [this.initialData?.coranLevel || ''],
      arabicProficiency: [this.initialData?.arabicProficiency || ''],
      fiqh: this.fb.array([]),
      aqida: this.fb.array([]),
    });

    this.initialData?.fiqh?.forEach(item => this.fiqh.push(this.createKnowledgeItem(item)));
    this.initialData?.aqida?.forEach(item => this.aqida.push(this.createKnowledgeItem(item)));

    this.knowledgeForm.events
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.cdr.markForCheck());
  }

  createKnowledgeItem(data?: KnowledgeBookInput): FormGroup {
    return this.fb.group({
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
    this.save.emit(this.knowledgeForm.value as ReligiousKnowledge);
    this.onClose();
  }

  onClose(): void {
    this.closed.emit();
  }
}
