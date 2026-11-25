import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { LucideTag, LucideTrash } from '@lucide/angular';
import {
  UiBadgeComponent,
  UiButtonDirective,
  UiControlDirective,
  UiFormFieldComponent,
} from '../../../../shared/ui';

@Component({
  selector: 'app-phase-form-item',
  imports: [
    ReactiveFormsModule,
    UiBadgeComponent,
    UiButtonDirective,
    UiFormFieldComponent,
    UiControlDirective,
    LucideTag,
    LucideTrash,
  ],
  templateUrl: './phase-form-item.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./phase-form-item.component.scss'],
})
export class PhaseFormItemComponent {
  @Input() phaseForm!: FormGroup;
  @Input() index!: number;
  @Output() delete = new EventEmitter<number>();

  onDelete(): void {
    this.delete.emit(this.index);
  }
}
