import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Club } from '../../../../core/models/member-data.model';
import { ValidationMessageComponent } from '../../../../shared/components/validation-message/validation-message.component';
import { UiButtonDirective, UiFormFieldComponent } from '../../../../shared/ui';

@Component({
  selector: 'app-club-form',
  imports: [ReactiveFormsModule, ValidationMessageComponent, UiFormFieldComponent, UiButtonDirective],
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

  onSubmit(): void {
    if (this.clubForm.invalid) {
      this.clubForm.markAllAsTouched();
      return;
    }
    this.save.emit(this.clubForm.value);
  }
}
