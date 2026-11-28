import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Club } from '../../../../core/models/member-data.model';
import { UiButtonDirective, UiControlDirective, UiFormFieldComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-club-form',
  imports: [ReactiveFormsModule, UiFormFieldComponent, UiControlDirective, UiButtonDirective],
  templateUrl: './club-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./club-form.component.scss'],
})
export class ClubFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);

  @Input() club: Club | null = null;
  @Input() isSaving = false;
  @Output() save = new EventEmitter<Club>();
  @Output() closeModal = new EventEmitter<void>();

  clubForm!: FormGroup;

  ngOnInit(): void {
    this.clubForm = this.fb.group({
      id: [this.club?.id],
      name: [this.club?.name || '', [Validators.required, Validators.minLength(3)]],
    });
  }

  get nameError(): string | null {
    const ctrl = this.clubForm?.get('name');
    if (!ctrl || !ctrl.invalid || (!ctrl.dirty && !ctrl.touched)) return null;
    if (ctrl.hasError('required')) return 'Ce champ est requis.';
    if (ctrl.hasError('minlength')) return 'Minimum 3 caractères requis.';
    return 'Valeur invalide.';
  }

  onSubmit(): void {
    if (this.clubForm.invalid) {
      this.clubForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.clubForm.value);
  }
}
