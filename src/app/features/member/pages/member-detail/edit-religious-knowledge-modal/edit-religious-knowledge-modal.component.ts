import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucidePlus, LucideTrash2 } from '@lucide/angular';
import { ReligiousKnowledge } from '../../../../../core/models/member-data.model';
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
  styleUrls: ['./edit-religious-knowledge-modal.component.scss'],
})
export class EditReligiousKnowledgeModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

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
  }

  createKnowledgeItem(data?: KnowledgeBookInput): FormGroup {
    return this.fb.group({
      bookName: [data?.bookName || '', Validators.required],
      teacherName: [data?.teacherName || ''],
      learningPlace: [data?.learningPlace || ''],
    });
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
    if (this.knowledgeForm.valid) {
      this.save.emit(this.knowledgeForm.value);
      this.onClose();
    }
  }

  onClose(): void {
    this.closed.emit();
  }
}
